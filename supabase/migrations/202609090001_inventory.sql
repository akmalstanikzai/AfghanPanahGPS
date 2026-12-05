begin;
create table public.inventory_stock (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 kind text not null check(kind in ('device','sim')),
 received_on date not null default current_date,
 device_model text,
 device_brand text,
 device_imei text,
 sim_provider_name text,
 sim_number text,
 quantity integer not null check(quantity > 0),
 created_at timestamptz not null default now(),
 constraint inventory_required_fields check (
 (kind='device' and nullif(trim(device_model),'') is not null and nullif(trim(device_brand),'') is not null and nullif(trim(device_imei),'') is not null) or
 (kind='sim' and nullif(trim(sim_provider_name),'') is not null and nullif(trim(sim_number),'') is not null))
);
alter table public.inventory_stock enable row level security;
create policy "Users manage own inventory" on public.inventory_stock for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create index inventory_stock_owner_idx on public.inventory_stock(owner_id);
notify pgrst, 'reload schema';
commit;
