-- Review and run manually in Supabase. This file does not run itself.
-- Preserve all cash accounts, finance records and contracts.
begin;
lock table public.money_accounts,public.money_transfers,public.finance_records,public.contracts,public.company_payment_requests in share row exclusive mode;
do $$
declare target_owner uuid;
begin
 if (select count(distinct owner_id) from public.money_accounts)<>1 then
  raise exception 'Expected one account owner. Nothing deleted.';
 end if;
 select owner_id into target_owner from public.money_accounts limit 1;
 if exists(select 1 from public.finance_records f join public.money_accounts a on a.id=f.account_id where a.owner_id=target_owner and a.account_type in ('bank','sarafi'))
 or exists(select 1 from public.contracts c join public.money_accounts a on a.id=c.payment_account_id where a.owner_id=target_owner and a.account_type in ('bank','sarafi'))
 or exists(select 1 from public.company_payment_requests r join public.money_accounts a on a.id=r.account_id where a.owner_id=target_owner and a.account_type in ('bank','sarafi')) then
  raise exception 'Test account has linked business payments. Nothing deleted; reconcile those payments first.';
 end if;
 delete from public.money_transfers where owner_id=target_owner;
 if exists(select 1 from public.money_account_balances where owner_id=target_owner and account_type='cash' and balance<0) then
  raise exception 'Cash would become negative after reversing test transfers. Nothing deleted.';
 end if;
 delete from public.money_accounts where owner_id=target_owner and account_type in ('bank','sarafi');
end $$;
commit;
select account_name,account_type,currency,balance from public.money_account_balances order by account_name;
select count(*) as remaining_transfers from public.money_transfers;
