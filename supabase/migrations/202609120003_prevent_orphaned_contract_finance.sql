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
