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
