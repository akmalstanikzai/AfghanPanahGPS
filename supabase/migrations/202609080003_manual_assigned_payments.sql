-- Branch and technician receipts are recorded manually in Finance.
-- Existing receipts are preserved until an incorrect receipt is specifically identified.
create or replace function public.initialize_contract_finance() returns trigger language plpgsql set search_path = public as $$
begin
  if new.contract_data->>'history_action' = 'edit' and new.parent_contract_id is not null then
    update public.contracts set finance_active = false where id = new.parent_contract_id and owner_id = new.owner_id;
    update public.finance_records set contract_id = new.id where contract_id = new.parent_contract_id and owner_id = new.owner_id;
  elsif new.payment_responsibility = 'company' and new.initial_payment > 0 then
    insert into public.finance_records(owner_id, record_type, contract_id, transportation_company_id, branch_id, technician_id, recipient_type, amount, record_date)
    values (new.owner_id, 'collection', new.id, new.transportation_company_id,
      case when new.payment_responsibility = 'assigned' then new.branch_id end,
      case when new.payment_responsibility = 'assigned' and new.branch_id is null then new.technician_id end,
      case when new.payment_responsibility = 'company' then 'company' when new.branch_id is not null then 'branch' else 'technician' end,
      new.initial_payment, current_date);
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';
