-- KYNEX: painéis financeiros individuais por usuário.
-- Não cria colaboração, convites ou membros. Cada painel pertence ao usuário autenticado.
begin;

create table if not exists public.financial_workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  is_default boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists financial_workspaces_one_default_per_owner
  on public.financial_workspaces(owner_id) where is_default = true;
create index if not exists financial_workspaces_owner_created
  on public.financial_workspaces(owner_id, created_at);

-- Um painel padrão por usuário existente; idempotente.
insert into public.financial_workspaces(owner_id, name, is_default)
select u.id, 'Meu painel', true
from auth.users u
where not exists (
  select 1 from public.financial_workspaces w where w.owner_id = u.id
);

-- Todos os módulos financeiros recebem workspace_id.
alter table public.accounts add column if not exists workspace_id uuid;
alter table public.transactions add column if not exists workspace_id uuid;
alter table public.cards add column if not exists workspace_id uuid;
alter table public.card_invoices add column if not exists workspace_id uuid;
alter table public.bills add column if not exists workspace_id uuid;
alter table public.budgets add column if not exists workspace_id uuid;
alter table public.goals add column if not exists workspace_id uuid;
alter table public.investments add column if not exists workspace_id uuid;
alter table public.receivables add column if not exists workspace_id uuid;
alter table public.loans add column if not exists workspace_id uuid;

-- Preserva cada registro existente e associa-o ao painel padrão do próprio dono.
update public.accounts t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;
update public.transactions t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;
update public.cards t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;
update public.card_invoices t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;
update public.bills t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;
update public.budgets t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;
update public.goals t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;
update public.investments t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;
update public.receivables t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;
update public.loans t set workspace_id = w.id from public.financial_workspaces w
where t.workspace_id is null and w.owner_id = t.owner_id and w.is_default;

-- Falha explicitamente se houver registro órfão; não descarta nem adivinha proprietário.
do $$
declare tbl text;
declare missing_count bigint;
begin
  foreach tbl in array array['accounts','transactions','cards','card_invoices','bills','budgets','goals','investments','receivables','loans'] loop
    execute format('select count(*) from public.%I where workspace_id is null', tbl) into missing_count;
    if missing_count > 0 then
      raise exception 'Migração cancelada: % registro(s) sem painel em public.%.', missing_count, tbl;
    end if;
  end loop;
end $$;

alter table public.accounts alter column workspace_id set not null;
alter table public.transactions alter column workspace_id set not null;
alter table public.cards alter column workspace_id set not null;
alter table public.card_invoices alter column workspace_id set not null;
alter table public.bills alter column workspace_id set not null;
alter table public.budgets alter column workspace_id set not null;
alter table public.goals alter column workspace_id set not null;
alter table public.investments alter column workspace_id set not null;
alter table public.receivables alter column workspace_id set not null;
alter table public.loans alter column workspace_id set not null;

alter table public.accounts add constraint accounts_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;
alter table public.transactions add constraint transactions_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;
alter table public.cards add constraint cards_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;
alter table public.card_invoices add constraint card_invoices_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;
alter table public.bills add constraint bills_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;
alter table public.budgets add constraint budgets_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;
alter table public.goals add constraint goals_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;
alter table public.investments add constraint investments_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;
alter table public.receivables add constraint receivables_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;
alter table public.loans add constraint loans_workspace_id_fkey foreign key (workspace_id) references public.financial_workspaces(id) on delete cascade;

create index if not exists accounts_workspace_id_idx on public.accounts(workspace_id);
create index if not exists transactions_workspace_id_idx on public.transactions(workspace_id);
create index if not exists cards_workspace_id_idx on public.cards(workspace_id);
create index if not exists card_invoices_workspace_id_idx on public.card_invoices(workspace_id);
create index if not exists bills_workspace_id_idx on public.bills(workspace_id);
create index if not exists budgets_workspace_id_idx on public.budgets(workspace_id);
create index if not exists goals_workspace_id_idx on public.goals(workspace_id);
create index if not exists investments_workspace_id_idx on public.investments(workspace_id);
create index if not exists receivables_workspace_id_idx on public.receivables(workspace_id);
create index if not exists loans_workspace_id_idx on public.loans(workspace_id);

-- Impede referências cruzadas entre painéis (ex.: transação de um painel
-- apontando para conta ou cartão de outro painel).
create unique index if not exists accounts_id_workspace_uidx on public.accounts(id, workspace_id);
create unique index if not exists cards_id_workspace_uidx on public.cards(id, workspace_id);
alter table public.transactions drop constraint if exists transactions_account_id_fkey;
alter table public.transactions drop constraint if exists transactions_card_id_fkey;
alter table public.card_invoices drop constraint if exists card_invoices_card_id_fkey;
alter table public.transactions
  add constraint transactions_account_workspace_fkey
  foreign key (account_id, workspace_id) references public.accounts(id, workspace_id) on delete set null (account_id);
alter table public.transactions
  add constraint transactions_card_workspace_fkey
  foreign key (card_id, workspace_id) references public.cards(id, workspace_id) on delete set null (card_id);
alter table public.card_invoices
  add constraint card_invoices_card_workspace_fkey
  foreign key (card_id, workspace_id) references public.cards(id, workspace_id) on delete cascade;

create or replace function public.owns_financial_workspace(target_workspace_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.financial_workspaces w
    where w.id = target_workspace_id and w.owner_id = auth.uid()
      and w.is_archived = false
  );
$$;
revoke all on function public.owns_financial_workspace(uuid) from public;
grant execute on function public.owns_financial_workspace(uuid) to authenticated;

alter table public.financial_workspaces enable row level security;
drop policy if exists financial_workspaces_owner_all on public.financial_workspaces;
drop policy if exists financial_workspaces_owner_select on public.financial_workspaces;
drop policy if exists financial_workspaces_owner_insert on public.financial_workspaces;
drop policy if exists financial_workspaces_owner_update on public.financial_workspaces;
create policy financial_workspaces_owner_select on public.financial_workspaces
for select to authenticated using (owner_id = auth.uid());
create policy financial_workspaces_owner_insert on public.financial_workspaces
for insert to authenticated with check (owner_id = auth.uid());
create policy financial_workspaces_owner_update on public.financial_workspaces
for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

grant select, insert, update on public.financial_workspaces to authenticated;
revoke delete on public.financial_workspaces from authenticated;

-- Remove as políticas permissivas antigas: RLS permissiva combina políticas com OR.
drop policy if exists accounts_owner_all on public.accounts;
drop policy if exists transactions_owner_all on public.transactions;
drop policy if exists cards_owner_all on public.cards;
drop policy if exists invoices_owner_all on public.card_invoices;
drop policy if exists bills_owner_all on public.bills;
drop policy if exists budgets_owner_all on public.budgets;
drop policy if exists goals_owner_all on public.goals;
drop policy if exists investments_owner_all on public.investments;
drop policy if exists receivables_owner_all on public.receivables;
drop policy if exists loans_owner_all on public.loans;

do $$
declare tbl text;
begin
  foreach tbl in array array['accounts','transactions','cards','card_invoices','bills','budgets','goals','investments','receivables','loans'] loop
    execute format('drop policy if exists %I on public.%I', tbl || '_workspace_select', tbl);
    execute format('drop policy if exists %I on public.%I', tbl || '_workspace_insert', tbl);
    execute format('drop policy if exists %I on public.%I', tbl || '_workspace_update', tbl);
    execute format('drop policy if exists %I on public.%I', tbl || '_workspace_delete', tbl);
    execute format('create policy %I on public.%I for select to authenticated using (owner_id = auth.uid() and public.owns_financial_workspace(workspace_id))', tbl || '_workspace_select', tbl);
    execute format('create policy %I on public.%I for insert to authenticated with check (owner_id = auth.uid() and public.owns_financial_workspace(workspace_id))', tbl || '_workspace_insert', tbl);
    execute format('create policy %I on public.%I for update to authenticated using (owner_id = auth.uid() and public.owns_financial_workspace(workspace_id)) with check (owner_id = auth.uid() and public.owns_financial_workspace(workspace_id))', tbl || '_workspace_update', tbl);
    execute format('create policy %I on public.%I for delete to authenticated using (owner_id = auth.uid() and public.owns_financial_workspace(workspace_id))', tbl || '_workspace_delete', tbl);
  end loop;
end $$;

create or replace function public.create_financial_workspace(workspace_name text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.'; end if;
  if length(trim(coalesce(workspace_name,''))) not between 1 and 80 then raise exception 'O nome deve ter de 1 a 80 caracteres.'; end if;
  insert into public.financial_workspaces(owner_id,name,is_default)
  values(auth.uid(),trim(workspace_name),not exists(select 1 from public.financial_workspaces where owner_id=auth.uid() and is_default))
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.create_financial_workspace(text) from public;
grant execute on function public.create_financial_workspace(text) to authenticated;

create or replace function public.set_default_financial_workspace(target_workspace_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Autenticação necessária.'; end if;
  if not exists(select 1 from public.financial_workspaces where id=target_workspace_id and owner_id=auth.uid() and not is_archived) then
    raise exception 'Painel não encontrado ou arquivado.';
  end if;
  update public.financial_workspaces set is_default=false,updated_at=now()
    where owner_id=auth.uid() and is_default;
  update public.financial_workspaces set is_default=true,updated_at=now()
    where id=target_workspace_id and owner_id=auth.uid();
end;
$$;
revoke all on function public.set_default_financial_workspace(uuid) from public;
grant execute on function public.set_default_financial_workspace(uuid) to authenticated;