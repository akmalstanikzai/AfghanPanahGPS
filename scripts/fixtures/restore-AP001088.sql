-- Reject legacy clients that insert an edit as another contract.
-- Edits must UPDATE the existing row; new contracts and renewals still INSERT.
begin;
create or replace function public.require_contract_edit_in_place()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.contract_data->>'history_action' = 'edit' then
    raise exception 'Contract edits must update the original contract. Refresh the application and use Edit.';
  end if;
  return new;
end $$;
drop trigger if exists aa_contract_edit_in_place on public.contracts;
create trigger aa_contract_edit_in_place before insert on public.contracts
for each row execute function public.require_contract_edit_in_place();
notify pgrst, 'reload schema';
commit;

-- Keep deletion of an old edit version from stranding an inactive original.
begin;
create or replace function public.prevent_orphaned_contract_finance()
returns trigger language plpgsql set search_path=public as $$
begin
 if old.contract_data->>'history_action'='edit' and exists (
   select 1 from public.contracts p where p.id=old.parent_contract_id
   and p.owner_id=old.owner_id and p.finance_active=false
 ) then
   raise exception 'LINKED_RECORDS: Restore or resolve the previous contract and its payments before deleting this edit version.';
 end if;
 return old;
end $$;
drop trigger if exists prevent_orphaned_contract_finance on public.contracts;
create trigger prevent_orphaned_contract_finance before delete on public.contracts
for each row execute function public.prevent_orphaned_contract_finance();
commit;

-- Repair only the verified AP001088. No receipts or amounts are changed.
begin;
lock table public.contracts in access exclusive mode;
do $$
declare c public.contracts; stock_trigger_enabled boolean;
begin
 select * into strict c from public.contracts where contract_number='AP001088';
 if c.payment_responsibility is distinct from 'assigned'
 or c.branch_id is not null
 or not exists(select 1 from public.technicians t where t.id=c.technician_id and t.technician_code='TECH0002')
 or (c.contract_data->>'total_amount_number')::numeric<>5400
 or c.discount_amount is distinct from 700::numeric
 or exists(select 1 from public.contracts v where v.parent_contract_id=c.id)
 or exists(select 1 from public.finance_records f where f.contract_id=c.id and f.record_type='collection') then
   raise exception 'AP001088 differs from the verified result. Nothing changed.';
 end if;
 if c.finance_active=false then
   -- Historical finance repair, not a new installation. Preserve inventory data.
   select exists(select 1 from pg_trigger where tgrelid='public.contracts'::regclass
     and tgname='zz_contract_installation_stock' and tgenabled='O') into stock_trigger_enabled;
   if stock_trigger_enabled then alter table public.contracts disable trigger zz_contract_installation_stock; end if;
   update public.contracts set finance_active=true where id=c.id;
   if stock_trigger_enabled then alter table public.contracts enable trigger zz_contract_installation_stock; end if;
 end if;
end $$;
commit;
select contract_number,finance_active,
 (contract_data->>'total_amount_number')::numeric-discount_amount as remaining_afn
from public.contracts where contract_number='AP001088';
