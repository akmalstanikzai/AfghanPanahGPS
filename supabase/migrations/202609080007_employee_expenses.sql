-- Add employee expense responsibility while retaining Main office as admin.
alter table public.expenses add column if not exists employee_id uuid references public.employees(id) on delete set null;
alter table public.expenses drop constraint if exists expenses_responsibility_type_check;
alter table public.expenses add constraint expenses_responsibility_type_check check (responsibility_type in ('admin','branch','technician','employee'));
alter table public.expenses drop constraint if exists expenses_responsibility_target;
alter table public.expenses add constraint expenses_responsibility_target check (
 (responsibility_type = 'admin' and branch_id is null and technician_id is null and employee_id is null) or
 (responsibility_type = 'branch' and branch_id is not null and technician_id is null and employee_id is null) or
 (responsibility_type = 'technician' and technician_id is not null and branch_id is null and employee_id is null) or
 (responsibility_type = 'employee' and employee_id is not null and branch_id is null and technician_id is null)
);
create index if not exists expenses_employee_idx on public.expenses(employee_id);
notify pgrst, 'reload schema';
