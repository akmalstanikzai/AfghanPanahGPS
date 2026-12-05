-- RouteCore GPS Management: initial database migration.
-- Run this entire file once in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql security invoker set search_path = public as $$
begin new.updated_at = now(); return new; end;
$$;

create table if not exists public.transportation_companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  company_owner text not null,
  phone_number text not null,
  address text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transportation_companies_name_not_blank check (length(btrim(name)) > 0),
  constraint transportation_companies_owner_name_unique unique (owner_id, name)
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  full_name text not null check (length(btrim(full_name)) > 0),
  phone_number text not null check (length(btrim(phone_number)) > 0),
  nid text not null check (length(btrim(nid)) > 0),
  province text not null check (length(btrim(province)) > 0),
  email text,
  transportation_company_id uuid not null references public.transportation_companies(id) on delete restrict,
  customer_role text not null check (customer_role in ('driver', 'owner')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_owner_nid_unique unique (owner_id, nid)
);

create index if not exists customers_owner_id_idx on public.customers(owner_id);
create index if not exists customers_company_id_idx on public.customers(transportation_company_id);
create index if not exists customers_full_name_idx on public.customers(full_name);
create index if not exists transportation_companies_owner_id_idx on public.transportation_companies(owner_id);

drop trigger if exists transportation_companies_set_updated_at on public.transportation_companies;
create trigger transportation_companies_set_updated_at before update on public.transportation_companies for each row execute function public.set_updated_at();
drop trigger if exists customers_set_updated_at on public.customers;
create trigger customers_set_updated_at before update on public.customers for each row execute function public.set_updated_at();

alter table public.transportation_companies enable row level security;
alter table public.customers enable row level security;

-- Authenticated users can perform every required CRUD action on only their own data.
drop policy if exists "Users manage own transportation companies" on public.transportation_companies;
create policy "Users manage own transportation companies" on public.transportation_companies
for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Users manage own customers" on public.customers;
create policy "Users manage own customers" on public.customers
for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

notify pgrst, 'reload schema';
