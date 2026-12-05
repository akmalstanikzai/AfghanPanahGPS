-- Expenses and finance ledger for branches, technicians, employees, and administration.
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason text not null check (length(btrim(reason)) > 0),
  responsibility_type text not null check (responsibility_type in ('admin', 'branch', 'technician')),
  branch_id uuid references public.branches(id) on delete set null,
  technician_id uuid references public.technicians(id) on delete set null,
  expense_date date not null default current_date,
  amount numeric(14,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  constraint expenses_responsibility_target check (
    (responsibility_type = 'admin' and branch_id is null and technician_id is null) or
    (responsibility_type = 'branch' and branch_id is not null and technician_id is null) or
    (responsibility_type = 'technician' and technician_id is not null and branch_id is null)
  )
);

create table if not exists public.finance_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('salary', 'contract_allocation', 'collection')),
  employee_id uuid references public.employees(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  technician_id uuid references public.technicians(id) on delete set null,
  contract_id uuid references public.contracts(id) on delete set null,
  recipient_type text check (recipient_type in ('branch', 'technician')),
  amount numeric(14,2) not null check (amount > 0),
  branch_percentage numeric(5,2),
  technician_percentage numeric(5,2),
  branch_share numeric(14,2) not null default 0,
  technician_share numeric(14,2) not null default 0,
  record_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists expenses_owner_date_idx on public.expenses(owner_id, expense_date desc);
create index if not exists finance_records_owner_date_idx on public.finance_records(owner_id, record_date desc);
alter table public.expenses enable row level security;
alter table public.finance_records enable row level security;
drop policy if exists "Users manage own expenses" on public.expenses;
create policy "Users manage own expenses" on public.expenses for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Users manage own finance records" on public.finance_records;
create policy "Users manage own finance records" on public.finance_records for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
notify pgrst, 'reload schema';