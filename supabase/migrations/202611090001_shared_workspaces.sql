-- Kynex 2.0: espaços financeiros individuais e compartilhados
-- Migração aditiva: preserva owner_id e os dados existentes.
create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Meu espaço',
  workspace_type text not null default 'personal'
    check (workspace_type in ('personal','shared')),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member','viewer')),
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index if not exists workspace_members_user_id_idx
  on public.workspace_members(user_id);

-- Cada usuário existente recebe um espaço pessoal. A migração é idempotente.
insert into public.workspaces (name, workspace_type, owner_id)
select 'Meu espaço', 'personal', u.id
from auth.users u
where not exists (
  select 1 from public.workspaces w
  where w.owner_id = u.id and w.workspace_type = 'personal'
);

insert into public.workspace_members (workspace_id, user_id, role)
select w.id, w.owner_id, 'owner'
from public.workspaces w
on conflict (workspace_id, user_id) do nothing;

-- workspace_id é inicialmente opcional para não quebrar clientes antigos.
alter table public.accounts add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.transactions add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.cards add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.card_invoices add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.bills add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.budgets add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.goals add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.investments add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;

-- Associa registros antigos ao espaço pessoal de seu proprietário.
update public.accounts t set workspace_id = w.id from public.workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.workspace_type = 'personal';
update public.transactions t set workspace_id = w.id from public.workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.workspace_type = 'personal';
update public.cards t set workspace_id = w.id from public.workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.workspace_type = 'personal';
update public.card_invoices t set workspace_id = w.id from public.workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.workspace_type = 'personal';
update public.bills t set workspace_id = w.id from public.workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.workspace_type = 'personal';
update public.budgets t set workspace_id = w.id from public.workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.workspace_type = 'personal';
update public.goals t set workspace_id = w.id from public.workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.workspace_type = 'personal';
update public.investments t set workspace_id = w.id from public.workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.workspace_type = 'personal';

create or replace function public.is_workspace_member(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace_id
      and wm.user_id = auth.uid()
  );
$$;

revoke all on function public.is_workspace_member(uuid) from public;
grant execute on function public.is_workspace_member(uuid) to authenticated;

create or replace function public.can_edit_workspace(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner','admin','member')
  );
$;

revoke all on function public.can_edit_workspace(uuid) from public;
grant execute on function public.can_edit_workspace(uuid) to authenticated;
grant select on public.workspaces, public.workspace_members to authenticated;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;

drop policy if exists "Members can view their workspaces" on public.workspaces;
create policy "Members can view their workspaces"
on public.workspaces for select to authenticated
using (public.is_workspace_member(id));

drop policy if exists "Members can view workspace membership" on public.workspace_members;
create policy "Members can view workspace membership"
on public.workspace_members for select to authenticated
using (public.is_workspace_member(workspace_id));

-- Acesso aos registros do espaço: políticas permissivas somam-se às políticas
-- antigas de owner_id, preservando compatibilidade com o app anterior.
do $$
declare tbl text;
begin
  foreach tbl in array array['accounts','transactions','cards','card_invoices','bills','budgets','goals','investments']
  loop
    execute format('drop policy if exists "Workspace members can read %I" on public.%I', tbl, tbl);
    execute format('create policy "Workspace members can read %I" on public.%I for select to authenticated using (public.is_workspace_member(workspace_id))', tbl, tbl);
    execute format('drop policy if exists "Workspace members can insert %I" on public.%I', tbl, tbl);
    execute format('create policy "Workspace members can insert %I" on public.%I for insert to authenticated with check (public.can_edit_workspace(workspace_id) and owner_id = auth.uid())', tbl, tbl);
    execute format('drop policy if exists "Workspace members can update %I" on public.%I', tbl, tbl);
    execute format('create policy "Workspace members can update %I" on public.%I for update to authenticated using (public.can_edit_workspace(workspace_id)) with check (public.can_edit_workspace(workspace_id))', tbl, tbl);
    execute format('drop policy if exists "Workspace members can delete %I" on public.%I', tbl, tbl);
    execute format('create policy "Workspace members can delete %I" on public.%I for delete to authenticated using (public.can_edit_workspace(workspace_id))', tbl, tbl);
  end loop;
end $$;

-- Cria um espaço compartilhado e adiciona o criador como proprietário.
-- A inclusão de outra pessoa será feita por convite seguro em uma etapa posterior.
create or replace function public.create_shared_workspace(workspace_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare new_workspace_id uuid;
begin
  if auth.uid() is null then
    raise exception 'É necessário estar autenticado.';
  end if;
  if length(trim(coalesce(workspace_name, ''))) = 0 then
    raise exception 'Informe um nome para o espaço.';
  end if;

  insert into public.workspaces (name, workspace_type, owner_id)
  values (trim(workspace_name), 'shared', auth.uid())
  returning id into new_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_workspace_id, auth.uid(), 'owner');

  return new_workspace_id;
end;
$$;

revoke all on function public.create_shared_workspace(text) from public;
grant execute on function public.create_shared_workspace(text) to authenticated;
