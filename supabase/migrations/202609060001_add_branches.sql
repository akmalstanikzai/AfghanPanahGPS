-- Branches, branch inventory assignment, and branch contract accounting.
create sequence if not exists public.branch_number_sequence start with 1;

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  branch_code text not null unique default ('BR' || lpad(nextval('public.branch_number_sequence')::text, 4, '0')),
  branch_name text not null check (length(btrim(branch_name)) > 0),
  branch_location text not null check (length(btrim(branch_location)) > 0),
  agent_name text not null check (length(btrim(agent_name)) > 0),
  agent_phone_number text not null check (length(btrim(agent_phone_number)) > 0),
  install_one_year_percentage numeric(5,2) not null check (install_one_year_percentage between 0 and 100),
  install_six_month_percentage numeric(5,2) not null check (install_six_month_percentage between 0 and 100),
  update_one_year_percentage numeric(5,2) not null check (update_one_year_percentage between 0 and 100),
  update_six_month_percentage numeric(5,2) not null check (update_six_month_percentage between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.branch_device_assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  device_model text not null,
  device_imei text not null,
  quantity integer not null check (quantity > 0),
  assigned_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.branch_sim_assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  sim_provider_name text not null,
  sim_number text not null,
  quantity integer not null check (quantity > 0),
  assigned_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.contracts add column if not exists branch_id uuid references public.branches(id) on delete set null;
alter table public.contracts add column if not exists contract_term_months integer check (contract_term_months in (6, 12));
alter table public.contracts add column if not exists contract_operation text check (contract_operation in ('installation', 'update'));
alter table public.contracts add column if not exists amount_collected numeric(14,2) not null default 0 check (amount_collected >= 0);
alter table public.contracts add column if not exists amount_paid_to_office numeric(14,2) not null default 0 check (amount_paid_to_office >= 0);

create index if not exists branches_owner_id_idx on public.branches(owner_id);
create index if not exists branch_device_assignments_branch_id_idx on public.branch_device_assignments(branch_id);
create index if not exists branch_sim_assignments_branch_id_idx on public.branch_sim_assignments(branch_id);
create index if not exists contracts_branch_id_idx on public.contracts(branch_id);
drop trigger if exists branches_set_updated_at on public.branches;
create trigger branches_set_updated_at before update on public.branches for each row execute function public.set_updated_at();

alter table public.branches enable row level security;
alter table public.branch_device_assignments enable row level security;
alter table public.branch_sim_assignments enable row level security;
drop policy if exists "Users manage own branches" on public.branches;
create policy "Users manage own branches" on public.branches for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Users manage own branch device assignments" on public.branch_device_assignments;
create policy "Users manage own branch device assignments" on public.branch_device_assignments for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Users manage own branch sim assignments" on public.branch_sim_assignments;
create policy "Users manage own branch sim assignments" on public.branch_sim_assignments for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
notify pgrst, 'reload schema';
