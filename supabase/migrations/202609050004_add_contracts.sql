-- Contracts, renewals, and expiry tracking. Run after prior migrations.
create sequence if not exists public.contract_number_sequence start with 1083;

create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  contract_number text not null unique default ('AP' || lpad(nextval('public.contract_number_sequence')::text, 6, '0')),
  language text not null default 'ps' check (language in ('ps', 'fa')),
  status text not null default 'active' check (status in ('active', 'expired', 'renewed')),
  starts_on date not null,
  expires_on date not null,
  parent_contract_id uuid references public.contracts(id) on delete set null,
  contract_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contracts_dates_valid check (expires_on > starts_on)
);

create index if not exists contracts_owner_id_idx on public.contracts(owner_id);
create index if not exists contracts_expiry_idx on public.contracts(expires_on);
create index if not exists contracts_parent_id_idx on public.contracts(parent_contract_id);
drop trigger if exists contracts_set_updated_at on public.contracts;
create trigger contracts_set_updated_at before update on public.contracts for each row execute function public.set_updated_at();

alter table public.contracts enable row level security;
drop policy if exists "Users manage own contracts" on public.contracts;
create policy "Users manage own contracts" on public.contracts
for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
notify pgrst, 'reload schema';
