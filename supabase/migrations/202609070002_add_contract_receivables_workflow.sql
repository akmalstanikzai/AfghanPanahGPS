-- Contract receivables workflow
-- A contract belongs financially to its assigned branch when branch_id is set;
-- otherwise it belongs to its assigned main-office technician.
create index if not exists contracts_branch_technician_created_idx
  on public.contracts(branch_id, technician_id, created_at desc);
create index if not exists finance_records_collection_contract_idx
  on public.finance_records(contract_id, record_type, record_date desc)
  where record_type = 'collection';

comment on column public.contracts.branch_id is
  'When set, the full contract amount is owed by this branch. The technician may still be recorded as the installer.';
comment on column public.contracts.technician_id is
  'Installer. When branch_id is null, this main-office technician owes the full contract amount.';
notify pgrst, 'reload schema';