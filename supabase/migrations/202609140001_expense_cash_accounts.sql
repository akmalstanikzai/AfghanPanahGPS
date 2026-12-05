begin;
lock table public.expenses,public.money_accounts in share row exclusive mode;
alter table public.expenses add column if not exists account_id uuid references public.money_accounts(id);
-- Existing costs belong to the existing Main office cash account.
do $$ declare person uuid; cash uuid; matches integer;begin
 for person in select distinct owner_id from expenses where account_id is null loop
  select account_id into cash from money_cash_carryforward where owner_id=person;
  if cash is null then
   select count(*),min(id::text)::uuid into matches,cash from money_accounts where owner_id=person and account_type='cash' and currency='AFN';
   if matches<>1 then raise exception 'Choose the Main office cash account for historical expenses before applying this migration.';end if;
  end if;
  update expenses set account_id=cash where owner_id=person and account_id is null;
 end loop;
end $$;
create index if not exists expenses_account_idx on expenses(account_id);
create or replace view public.money_account_balances with (security_invoker=true) as
 select a.*,a.opening_balance
 +coalesce((select c.amount+c.expenses from public.money_cash_carryforward c where c.account_id=a.id and c.owner_id=a.owner_id),0)
 +coalesce((select sum(case when f.record_type='salary' then -f.amount else f.amount end) from public.finance_records f where f.account_id=a.id and f.owner_id=a.owner_id),0)
 +coalesce((select sum(t.amount) from public.money_transfers t where t.to_account_id=a.id and t.owner_id=a.owner_id),0)
 -coalesce((select sum(t.amount) from public.money_transfers t where t.from_account_id=a.id and t.owner_id=a.owner_id),0) -coalesce((select sum(e.amount) from public.expenses e where e.account_id=a.id and e.owner_id=a.owner_id),0) as balance
 from public.money_accounts a;

create or replace function public.validate_expense_cash_account() returns trigger language plpgsql set search_path=public as $$
declare account money_account_balances; previous_amount numeric:=0;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text||':money',0));
 if new.account_id is null then raise exception 'ACCOUNT_REQUIRED';end if;
 select * into account from money_account_balances where id=new.account_id and owner_id=new.owner_id;
 if not found or account.account_type<>'cash' or account.currency<>'AFN' then raise exception 'ACCOUNT_UNAVAILABLE';end if;
 if tg_op='UPDATE' then
  if old.account_id=new.account_id then previous_amount:=old.amount;end if;
 end if;
 if account.status<>'active' and (tg_op='INSERT' or new.account_id is distinct from old.account_id or new.amount is distinct from old.amount) then raise exception 'ACCOUNT_UNAVAILABLE';end if;
 if new.amount<=0 or new.amount='NaN'::numeric then raise exception 'Invalid expense amount.';end if;
 if account.balance+previous_amount-new.amount<0 then raise exception 'INSUFFICIENT_ACCOUNT_BALANCE';end if;
 return new;
end $$;
drop trigger if exists validate_expense_cash_account on expenses;
create trigger validate_expense_cash_account before insert or update on expenses for each row execute function validate_expense_cash_account();
notify pgrst,'reload schema';
commit;
