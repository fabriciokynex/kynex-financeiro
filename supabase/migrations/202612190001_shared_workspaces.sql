-- Painéis compartilhados: o dono convida outra conta por código; membros leem e editam os dados do painel.
-- As linhas continuam com owner_id = dono do painel (o app envia esse valor).

create table if not exists public.financial_workspace_members (
  workspace_id uuid not null references public.financial_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('editor')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
alter table public.financial_workspace_members enable row level security;

create table if not exists public.financial_workspace_invites (
  code text primary key,
  workspace_id uuid not null references public.financial_workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users(id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.financial_workspace_invites enable row level security;

create or replace function public.can_access_financial_workspace(target_workspace_id uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from public.financial_workspaces w
    where w.id = target_workspace_id and w.is_archived = false
      and (w.owner_id = auth.uid()
           or exists (select 1 from public.financial_workspace_members m
                      where m.workspace_id = w.id and m.user_id = auth.uid()))
  );
$$;

create or replace function public.financial_workspace_owner(target_workspace_id uuid)
returns uuid language sql stable security definer set search_path to 'public' as $$
  select owner_id from public.financial_workspaces where id = target_workspace_id;
$$;

-- membros: cada um vê a própria participação; o dono vê e remove os membros dos seus painéis
create policy members_select on public.financial_workspace_members for select to authenticated
  using (user_id = auth.uid() or public.owns_financial_workspace(workspace_id));
create policy members_delete on public.financial_workspace_members for delete to authenticated
  using (user_id = auth.uid() or public.owns_financial_workspace(workspace_id));

-- convites: só o dono vê os convites dos seus painéis (criação e uso só por funções)
create policy invites_select on public.financial_workspace_invites for select to authenticated
  using (public.owns_financial_workspace(workspace_id));

-- membros também enxergam o painel (renomear/arquivar continua só com o dono)
create policy financial_workspaces_member_select on public.financial_workspaces for select to authenticated
  using (exists (select 1 from public.financial_workspace_members m where m.workspace_id = financial_workspaces.id and m.user_id = auth.uid()));

-- dados financeiros: acesso por painel (dono ou membro), linhas sempre do dono do painel
do $$
declare t text;
begin
  foreach t in array array['accounts','cards','transactions','card_invoices','bills','budgets','goals','investments','receivables','loans'] loop
    execute format('drop policy if exists %I on public.%I', t||'_workspace_select', t);
    execute format('drop policy if exists %I on public.%I', t||'_workspace_insert', t);
    execute format('drop policy if exists %I on public.%I', t||'_workspace_update', t);
    execute format('drop policy if exists %I on public.%I', t||'_workspace_delete', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.can_access_financial_workspace(workspace_id))', t||'_workspace_select', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.can_access_financial_workspace(workspace_id))', t||'_workspace_delete', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.can_access_financial_workspace(workspace_id) and owner_id = public.financial_workspace_owner(workspace_id))', t||'_workspace_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.can_access_financial_workspace(workspace_id)) with check (public.can_access_financial_workspace(workspace_id) and owner_id = public.financial_workspace_owner(workspace_id))', t||'_workspace_update', t);
  end loop;
end $$;

create or replace function public.create_workspace_invite(target_workspace_id uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
declare new_code text;
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.'; end if;
  if not public.owns_financial_workspace(target_workspace_id) then raise exception 'Só o dono do painel pode convidar.'; end if;
  new_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.financial_workspace_invites(code, workspace_id, created_by) values (new_code, target_workspace_id, auth.uid());
  return new_code;
end; $$;

create or replace function public.accept_workspace_invite(invite_code text)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare inv public.financial_workspace_invites%rowtype;
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.'; end if;
  select * into inv from public.financial_workspace_invites
    where code = upper(trim(invite_code)) for update;
  if not found or inv.used_at is not null or inv.expires_at < now() then raise exception 'Código inválido ou expirado.'; end if;
  if public.financial_workspace_owner(inv.workspace_id) = auth.uid() then raise exception 'Este painel já é seu.'; end if;
  insert into public.financial_workspace_members(workspace_id, user_id) values (inv.workspace_id, auth.uid())
    on conflict do nothing;
  update public.financial_workspace_invites set used_by = auth.uid(), used_at = now() where code = inv.code;
  return inv.workspace_id;
end; $$;

revoke all on function public.create_workspace_invite(uuid) from public, anon;
revoke all on function public.accept_workspace_invite(text) from public, anon;
grant execute on function public.create_workspace_invite(uuid) to authenticated;
grant execute on function public.accept_workspace_invite(text) to authenticated;
grant execute on function public.can_access_financial_workspace(uuid) to authenticated;
grant execute on function public.financial_workspace_owner(uuid) to authenticated;
grant select, delete on public.financial_workspace_members to authenticated;
grant select on public.financial_workspace_invites to authenticated;
