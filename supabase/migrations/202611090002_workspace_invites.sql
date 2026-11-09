-- Kynex 2.0: convites para espaços compartilhados
create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null default 'member' check (role in ('admin','member','viewer')),
  invited_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

create index if not exists workspace_invites_email_idx
  on public.workspace_invites(lower(email));

alter table public.workspace_invites enable row level security;

drop policy if exists "Workspace managers view invites" on public.workspace_invites;
create policy "Workspace managers view invites"
on public.workspace_invites for select to authenticated
using (public.can_edit_workspace(workspace_id));

grant select on public.workspace_invites to authenticated;

create or replace function public.create_workspace_invite(
  target_workspace_id uuid,
  target_email text,
  target_role text default 'member'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare invite_id uuid;
begin
  if auth.uid() is null then
    raise exception 'É necessário estar autenticado.';
  end if;
  if not public.can_edit_workspace(target_workspace_id) then
    raise exception 'Você não tem permissão para convidar pessoas.';
  end if;
  if target_role not in ('admin','member','viewer') then
    raise exception 'Permissão inválida.';
  end if;
  if target_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then
    raise exception 'E-mail inválido.';
  end if;

  insert into public.workspace_invites(workspace_id,email,role,invited_by)
  values(target_workspace_id,lower(trim(target_email)),target_role,auth.uid())
  returning id into invite_id;

  return invite_id;
end;
$$;

revoke all on function public.create_workspace_invite(uuid,text,text) from public;
grant execute on function public.create_workspace_invite(uuid,text,text) to authenticated;

create or replace function public.accept_workspace_invite(invite_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare inv public.workspace_invites%rowtype;
declare current_email text;
begin
  if auth.uid() is null then
    raise exception 'É necessário estar autenticado.';
  end if;

  current_email := lower(coalesce(auth.jwt()->>'email',''));
  select * into inv
  from public.workspace_invites
  where id = invite_id and lower(email) = current_email
    and status = 'pending'
  for update;

  if not found then
    raise exception 'Convite não encontrado, expirado ou destinado a outro e-mail.';
  end if;

  insert into public.workspace_members(workspace_id,user_id,role)
  values(inv.workspace_id,auth.uid(),inv.role)
  on conflict(workspace_id,user_id) do update set role = excluded.role;

  update public.workspace_invites
  set status = 'accepted', accepted_at = now()
  where id = inv.id;

  return inv.workspace_id;
end;
$$;

revoke all on function public.accept_workspace_invite(uuid) from public;
grant execute on function public.accept_workspace_invite(uuid) to authenticated;
