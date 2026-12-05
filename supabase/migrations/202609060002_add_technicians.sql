-- Technicians and technician inventory allocation.
create sequence if not exists public.technician_number_sequence start with 1;

create table if not exists public.technicians (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  technician_code text not null unique default ('TECH' || lpad(nextval('public.technician_number_sequence')::text, 4, '0')),
  full_name text not null check (length(btrim(full_name)) > 0),
  father_name text not null check (length(btrim(father_name)) > 0),
  profile_photo_url text,
  phone_number text not null check (length(btrim(phone_number)) > 0),
  assigned_location text not null check (length(btrim(assigned_location)) > 0),
  nid text not null check (length(btrim(nid)) > 0),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint technicians_owner_nid_unique unique (owner_id, nid)
);

create table if not exists public.technician_device_assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  technician_id uuid not null references public.technicians(id) on delete cascade,
  device_model text not null,
  device_imei text not null,
  quantity integer not null check (quantity > 0),
  assigned_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.technician_sim_assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  technician_id uuid not null references public.technicians(id) on delete cascade,
  sim_provider_name text not null,
  sim_number text not null,
  quantity integer not null check (quantity > 0),
  assigned_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.contracts add column if not exists technician_id uuid references public.technicians(id) on delete set null;
create index if not exists technicians_owner_id_idx on public.technicians(owner_id);
create index if not exists technician_device_assignments_technician_id_idx on public.technician_device_assignments(technician_id);
create index if not exists technician_sim_assignments_technician_id_idx on public.technician_sim_assignments(technician_id);
create index if not exists contracts_technician_id_idx on public.contracts(technician_id);
drop trigger if exists technicians_set_updated_at on public.technicians;
create trigger technicians_set_updated_at before update on public.technicians for each row execute function public.set_updated_at();

alter table public.technicians enable row level security;
alter table public.technician_device_assignments enable row level security;
alter table public.technician_sim_assignments enable row level security;
drop policy if exists "Users manage own technicians" on public.technicians;
create policy "Users manage own technicians" on public.technicians for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Users manage own technician device assignments" on public.technician_device_assignments;
create policy "Users manage own technician device assignments" on public.technician_device_assignments for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Users manage own technician sim assignments" on public.technician_sim_assignments;
create policy "Users manage own technician sim assignments" on public.technician_sim_assignments for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
notify pgrst, 'reload schema';
