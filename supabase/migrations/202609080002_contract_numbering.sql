-- Allocate every new contract number on the server, safely beyond imported numbers.
create or replace function public.assign_contract_number() returns trigger language plpgsql security definer set search_path = public as $$
declare highest bigint; candidate bigint;
begin
  perform pg_advisory_xact_lock(20260908, 2);
  select coalesce(max(substring(contract_number from '^AP([0-9]+)$')::bigint),1082) into highest from public.contracts;
  candidate := nextval('public.contract_number_sequence');
  if candidate <= highest then candidate := highest + 1; perform setval('public.contract_number_sequence',candidate,true); end if;
  new.contract_number := 'AP' || lpad(candidate::text, greatest(6,length(candidate::text)), '0');
  return new;
end $$;
alter table public.contracts alter column contract_number drop default;
drop trigger if exists contracts_assign_number on public.contracts;
create trigger contracts_assign_number before insert on public.contracts for each row execute function public.assign_contract_number();
notify pgrst, 'reload schema';
