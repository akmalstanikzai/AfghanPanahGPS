-- Correct only the automatic initial technician receipt for AP001098.
-- Keep a private audit copy; do not infer or remove manual payments.
create table if not exists public.finance_receipt_corrections (
  original_record_id uuid primary key,
  owner_id uuid not null references auth.users(id),
  original_record jsonb not null,
  reason text not null,
  corrected_at timestamptz not null default now()
);
alter table public.finance_receipt_corrections enable row level security;
drop policy if exists "Users read own receipt corrections" on public.finance_receipt_corrections;
create policy "Users read own receipt corrections" on public.finance_receipt_corrections for select to authenticated using (owner_id = auth.uid());
grant select on public.finance_receipt_corrections to authenticated;
do $$
declare c public.contracts%rowtype; r public.finance_records%rowtype; matches integer;
begin
  select * into c from public.contracts where contract_number = 'AP001098' for update;
  if not found or c.payment_responsibility <> 'assigned' or c.branch_id is not null or c.technician_id is null or c.initial_payment <= 0 then
    raise notice 'AP001098 has no identifiable automatic technician receipt. No records changed.'; return;
  end if;
  select count(*) into matches from public.finance_records
    where contract_id = c.id and owner_id = c.owner_id and record_type = 'collection'
      and recipient_type = 'technician' and technician_id = c.technician_id
      and amount = c.initial_payment and created_at = c.created_at;
  if matches <> 1 then raise notice 'Automatic receipt could not be uniquely identified. No records changed.'; return; end if;
  select * into r from public.finance_records
    where contract_id = c.id and owner_id = c.owner_id and record_type = 'collection'
      and recipient_type = 'technician' and technician_id = c.technician_id
      and amount = c.initial_payment and created_at = c.created_at for update;
  insert into public.finance_receipt_corrections(original_record_id,owner_id,original_record,reason)
    values(r.id,r.owner_id,to_jsonb(r),'AP001098: contract creation incorrectly counted as money received from technician');
  delete from public.finance_records where id = r.id;
  update public.contracts set initial_payment = 0 where id = c.id;
  raise notice 'AP001098 automatic receipt corrected. Record actual money received through Finance.';
end $$;
notify pgrst, 'reload schema';
