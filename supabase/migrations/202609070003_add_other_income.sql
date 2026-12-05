-- Allow Finance to record money received from non-contract sources.
alter table public.finance_records drop constraint if exists finance_records_record_type_check;
alter table public.finance_records add constraint finance_records_record_type_check
  check (record_type in ('salary', 'contract_allocation', 'collection', 'income'));
notify pgrst, 'reload schema';