-- Employees, employment details, and document metadata.
create sequence if not exists public.employee_number_sequence start with 1;

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  employee_code text not null unique default ('EMP' || lpad(nextval('public.employee_number_sequence')::text, 5, '0')),
  full_name text not null check (length(btrim(full_name)) > 0),
  father_name text not null check (length(btrim(father_name)) > 0),
  phone_number text not null check (length(btrim(phone_number)) > 0),
  branch_id uuid references public.branches(id) on delete set null,
  department text not null check (department in ('IT', 'HR', 'Admin', 'Finance', 'Technical')),
  position text not null check (length(btrim(position)) > 0),
  joining_date date not null,
  employee_type text not null check (employee_type in ('full_time', 'part_time', 'contract')),
  employment_status text not null default 'active' check (employment_status in ('active', 'inactive', 'suspended')),
  address text not null check (length(btrim(address)) > 0),
  profile_photo_url text,
  nid text not null,
  emergency_contact text not null,
  salary numeric(14,2) not null check (salary >= 0),
  documents jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint employees_owner_nid_unique unique (owner_id, nid)
);

create index if not exists employees_owner_id_idx on public.employees(owner_id);
create index if not exists employees_branch_id_idx on public.employees(branch_id);
create index if not exists employees_department_idx on public.employees(department);
drop trigger if exists employees_set_updated_at on public.employees;
create trigger employees_set_updated_at before update on public.employees for each row execute function public.set_updated_at();
alter table public.employees enable row level security;
drop policy if exists "Users manage own employees" on public.employees;
create policy "Users manage own employees" on public.employees for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
notify pgrst, 'reload schema';
