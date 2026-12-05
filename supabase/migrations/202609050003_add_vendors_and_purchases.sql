-- Vendors and purchase records. Run after the previous GPS migrations.
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vendor_name text not null check (length(btrim(vendor_name)) > 0),
  phone_number text not null check (length(btrim(phone_number)) > 0),
  email text,
  address text not null check (length(btrim(address)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vendor_purchases (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vendor_id uuid not null references public.vendors(id) on delete restrict,
  product_name text not null check (length(btrim(product_name)) > 0),
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_price numeric(14, 2) not null check (unit_price >= 0),
  total_price numeric(14, 2) generated always as (quantity * unit_price) stored,
  purchased_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists vendors_owner_id_idx on public.vendors(owner_id);
create index if not exists vendor_purchases_owner_id_idx on public.vendor_purchases(owner_id);
create index if not exists vendor_purchases_vendor_id_idx on public.vendor_purchases(vendor_id);
create index if not exists vendor_purchases_purchased_at_idx on public.vendor_purchases(purchased_at desc);

drop trigger if exists vendors_set_updated_at on public.vendors;
create trigger vendors_set_updated_at before update on public.vendors
for each row execute function public.set_updated_at();

alter table public.vendors enable row level security;
alter table public.vendor_purchases enable row level security;
drop policy if exists "Users manage own vendors" on public.vendors;
create policy "Users manage own vendors" on public.vendors
for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Users manage own vendor purchases" on public.vendor_purchases;
create policy "Users manage own vendor purchases" on public.vendor_purchases
for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

notify pgrst, 'reload schema';
