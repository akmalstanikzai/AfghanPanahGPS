begin;
-- Carry forward the old dashboard balance once, without touching receipts or costs.
lock table public.money_accounts,public.finance_records,public.expenses,public.vendor_purchases in share row exclusive mode;
create table if not exists public.money_cash_carryforward(
 owner_id uuid primary key references auth.users(id),account_id uuid not null unique references public.money_accounts(id),
 amount numeric(18,2) not null,legacy_receipts numeric(18,2) not null,legacy_salaries numeric(18,2) not null,
 expenses numeric(18,2) not null,purchases numeric(18,2) not null,created_at timestamptz not null default now()
);
alter table public.money_cash_carryforward enable row level security;
drop policy if exists carryforward_read on public.money_cash_carryforward;
create policy carryforward_read on public.money_cash_carryforward for select to authenticated using(owner_id=auth.uid());
revoke all on public.money_cash_carryforward from anon,authenticated;
grant select on public.money_cash_carryforward to authenticated;
-- The automatic account has no invented responsible employee; one can be selected later.
do $$ declare rule record;begin
 for rule in select conname from pg_constraint where conrelid='public.money_accounts'::regclass and contype='c' and pg_get_constraintdef(oid) like '%responsible_employee_id%' loop
 execute format('alter table public.money_accounts drop constraint %I',rule.conname);
 end loop;
end $$;
-- Identify the account owner from the verified historical balance, never from a guessed user ID.
create temporary table main_office_target on commit drop as
select f.owner_id from public.finance_records f group by f.owner_id
having coalesce(sum(case when f.account_id is null and f.record_type in ('collection','income') then f.amount when f.account_id is null and f.record_type='salary' then -f.amount else 0 end),0)
 -coalesce((select sum(e.amount) from public.expenses e where e.owner_id=f.owner_id),0)
 -coalesce((select sum(p.total_price) from public.vendor_purchases p where p.owner_id=f.owner_id),0)=7540;
do $$ begin
 if (select count(*) from main_office_target)<>1 then raise exception 'Expected one account owner with exactly 7540 AFN of historical money. Nothing changed; recheck the current balance.';end if;
end $$;
do $$
declare person uuid; account uuid; receipts numeric; salaries numeric; costs numeric; purchases numeric;
begin
 for person in select owner_id from main_office_target loop
  if exists(select 1 from public.money_cash_carryforward where owner_id=person) then
   if not exists(select 1 from public.money_cash_carryforward where owner_id=person and amount=7540) then raise exception 'A different cash carry-forward already exists. Nothing changed.';end if;
   update public.money_accounts set account_name='Main office' where id=(select account_id from public.money_cash_carryforward where owner_id=person);
   continue;
  end if;
  select coalesce(sum(amount) filter(where record_type in ('collection','income')),0),coalesce(sum(amount) filter(where record_type='salary'),0)
   into receipts,salaries from public.finance_records where owner_id=person and account_id is null;
  select coalesce(sum(amount),0) into costs from public.expenses where owner_id=person;
  select coalesce(sum(total_price),0) into purchases from public.vendor_purchases where owner_id=person;
  insert into public.money_accounts(owner_id,account_type,account_name,currency,opening_balance,status,description)
   values(person,'cash','Main office','AFN',0,'active','Balance carried forward from the previous company money total. No historical records were deleted.') returning id into account;
  insert into public.money_cash_carryforward(owner_id,account_id,amount,legacy_receipts,legacy_salaries,expenses,purchases)
   values(person,account,receipts-salaries-costs-purchases,receipts,salaries,costs,purchases);
 end loop;
end $$;
create or replace view public.money_account_balances with (security_invoker=true) as
 select a.*,a.opening_balance
 +coalesce((select c.amount from public.money_cash_carryforward c where c.account_id=a.id and c.owner_id=a.owner_id),0)
 +coalesce((select sum(case when f.record_type='salary' then -f.amount else f.amount end) from public.finance_records f where f.account_id=a.id and f.owner_id=a.owner_id),0)
 +coalesce((select sum(t.amount) from public.money_transfers t where t.to_account_id=a.id and t.owner_id=a.owner_id),0)
 -coalesce((select sum(t.amount) from public.money_transfers t where t.from_account_id=a.id and t.owner_id=a.owner_id),0) as balance
 from public.money_accounts a;
notify pgrst,'reload schema';
commit;
select a.account_name,a.currency,a.balance from public.money_account_balances a join public.money_cash_carryforward c on c.account_id=a.id;
