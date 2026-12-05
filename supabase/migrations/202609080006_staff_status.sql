-- Allow suspended technicians and reject unavailable staff on new assignments.
alter table public.technicians drop constraint if exists technicians_status_check;
alter table public.technicians add constraint technicians_status_check check (status in ('active','inactive','suspended'));
create or replace function public.guard_contract_staff_status() returns trigger language plpgsql security invoker set search_path = public as $$
declare tech public.technicians%rowtype; employee record; nid_key text;
begin
  if new.technician_id is null then return new; end if;
  if tg_op = 'UPDATE' and new.technician_id is not distinct from old.technician_id then return new; end if;
  select * into tech from public.technicians where id = new.technician_id and owner_id = new.owner_id for share;
  if not found or tech.status <> 'active' then raise exception 'Only active staff can be assigned to a contract.'; end if;
  nid_key := translate(btrim(tech.nid),'۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩','01234567890123456789');
  for employee in select employment_status from public.employees where owner_id = new.owner_id and translate(btrim(nid),'۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩','01234567890123456789') = nid_key and nid_key <> '' for share loop
    if employee.employment_status <> 'active' then raise exception 'Only active staff can be assigned to a contract.'; end if;
  end loop;
  return new;
end $$;
drop trigger if exists contracts_staff_status on public.contracts;
create trigger contracts_staff_status before insert or update of technician_id on public.contracts for each row execute function public.guard_contract_staff_status();
notify pgrst, 'reload schema';
