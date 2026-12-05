begin;
create table public.money_accounts(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null default auth.uid() references auth.users(id),
 account_type text not null check(account_type in ('cash','bank','sarafi')),account_name text not null check(length(trim(account_name))>0),
 branch_id uuid references public.branches(id),responsible_employee_id uuid references public.employees(id),
 bank_name text,holder_name text,account_number text,iban text,sarafi_name text,saraf_name text,contact_number text,address text,description text,
 currency text not null default 'AFN' check(currency ~ '^[A-Z]{3}$'),opening_balance numeric(18,2) not null default 0 check(opening_balance>=0 and opening_balance<>'NaN'::numeric),
 status text not null default 'active' check(status in ('active','inactive')),created_at timestamptz not null default now(),
 unique(owner_id,account_name),
 check(account_type<>'bank' or (length(trim(bank_name))>0 and bank_name is not null and length(trim(holder_name))>0 and holder_name is not null and length(trim(account_number))>0 and account_number is not null)),
 check(account_type<>'sarafi' or (sarafi_name is not null and length(trim(sarafi_name))>0 and saraf_name is not null and length(trim(saraf_name))>0)),
 check(account_type<>'cash' or responsible_employee_id is not null)
);
alter table public.money_accounts enable row level security;
create policy money_accounts_own on public.money_accounts for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
grant select,insert,update on public.money_accounts to authenticated;
revoke delete on public.money_accounts from authenticated,anon;
create table public.money_transfers(
 id uuid primary key,owner_id uuid not null references auth.users(id),from_account_id uuid not null references public.money_accounts(id),to_account_id uuid not null references public.money_accounts(id),
 amount numeric(18,2) not null check(amount>0 and amount<>'NaN'::numeric),transfer_date date not null,description text,created_at timestamptz not null default now(),check(from_account_id<>to_account_id)
);
alter table public.money_transfers enable row level security;
create policy money_transfers_own on public.money_transfers for select to authenticated using(owner_id=auth.uid());
grant select on public.money_transfers to authenticated;
alter table public.finance_records add column account_id uuid references public.money_accounts(id);
alter table public.contracts add column payment_account_id uuid references public.money_accounts(id);
alter table public.company_payment_requests add column account_id uuid references public.money_accounts(id);
create index finance_records_account_idx on public.finance_records(account_id);
create index money_transfers_from_idx on public.money_transfers(from_account_id);
create index money_transfers_to_idx on public.money_transfers(to_account_id);
create or replace view public.money_account_balances with (security_invoker=true) as
 select a.*,a.opening_balance
 +coalesce((select sum(case when f.record_type='salary' then -f.amount else f.amount end) from public.finance_records f where f.account_id=a.id and f.owner_id=a.owner_id),0)
 +coalesce((select sum(t.amount) from public.money_transfers t where t.to_account_id=a.id and t.owner_id=a.owner_id),0)
 -coalesce((select sum(t.amount) from public.money_transfers t where t.from_account_id=a.id and t.owner_id=a.owner_id),0) as balance
 from public.money_accounts a;
grant select on public.money_account_balances to authenticated;
create function public.validate_money_account() returns trigger language plpgsql set search_path=public as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text||':money',0));
 if tg_op='UPDATE' then
  if (new.owner_id,new.account_type,new.currency,new.opening_balance) is distinct from (old.owner_id,old.account_type,old.currency,old.opening_balance) then raise exception 'Opening balance, currency and account type cannot change.';end if;
 end if;
 if new.branch_id is not null and not exists(select 1 from branches where id=new.branch_id and owner_id=new.owner_id) then raise exception 'Branch not found.';end if;
 if new.responsible_employee_id is not null and not exists(select 1 from employees where id=new.responsible_employee_id and owner_id=new.owner_id) then raise exception 'Employee not found.';end if;
 return new;
end $$;
create trigger validate_money_account before insert or update on public.money_accounts for each row execute function public.validate_money_account();
create function public.validate_finance_account() returns trigger language plpgsql set search_path=public as $$
declare account public.money_account_balances; old_id uuid; old_value numeric:=0; new_value numeric:=0; actor uuid;
begin
 if tg_op='DELETE' then actor:=old.owner_id;else actor:=new.owner_id;end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text||':money',0));
 if tg_op<>'INSERT' then old_id:=old.account_id;old_value:=case when old.record_type='salary' then -old.amount else old.amount end;end if;
 if tg_op<>'DELETE' then
  if new.account_id is null and tg_op='INSERT' and new.contract_id is not null then
   select payment_account_id into new.account_id from contracts where id=new.contract_id and owner_id=new.owner_id;
  end if;
  if new.account_id is null and tg_op='INSERT' then raise exception 'ACCOUNT_REQUIRED';end if;
  if new.account_id is not null then
   select * into account from money_account_balances where id=new.account_id and owner_id=new.owner_id;
   if not found then raise exception 'ACCOUNT_UNAVAILABLE';end if;
   new_value:=case when new.record_type='salary' then -new.amount else new.amount end;
   if tg_op='INSERT' or new.account_id is distinct from old_id or new_value<>old_value then
    if account.status<>'active' then raise exception 'ACCOUNT_UNAVAILABLE';end if;
    if account.currency<>'AFN' then raise exception 'ACCOUNT_CURRENCY';end if;
   end if;
   if account.balance-(case when old_id=new.account_id then old_value else 0 end)+new_value<0 then raise exception 'INSUFFICIENT_ACCOUNT_BALANCE';end if;
  end if;
 end if;
 if old_id is not null and (tg_op='DELETE' or old_id is distinct from new.account_id) then
  if (select balance from money_account_balances where id=old_id)-old_value<0 then raise exception 'INSUFFICIENT_ACCOUNT_BALANCE';end if;
 end if;
 if tg_op='DELETE' then return old;end if;return new;
end $$;
create trigger validate_finance_account before insert or update or delete on public.finance_records for each row execute function public.validate_finance_account();
create function public.transfer_money(request_id uuid,source_id uuid,destination_id uuid,transfer_amount numeric,transfer_on date,transfer_note text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare source money_account_balances; destination money_account_balances; previous money_transfers;
begin
 if auth.uid() is null then raise exception 'AUTH_REQUIRED';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':money',0));
 select * into previous from money_transfers where id=request_id;
 if found then
  if previous.owner_id<>auth.uid() or (previous.from_account_id,previous.to_account_id,previous.amount,previous.transfer_date,previous.description) is distinct from (source_id,destination_id,transfer_amount,transfer_on,transfer_note) then raise exception 'TRANSFER_INVALID';end if;
  return previous.id;
 end if;
 select * into source from money_account_balances where id=source_id and owner_id=auth.uid();
 select * into destination from money_account_balances where id=destination_id and owner_id=auth.uid();
 if source.id is null or destination.id is null or source.id=destination.id or source.status<>'active' or destination.status<>'active' or source.currency<>destination.currency or transfer_amount is null or transfer_amount='NaN'::numeric or transfer_amount<=0 or transfer_amount<>round(transfer_amount,2) or transfer_on is null or request_id is null then raise exception 'TRANSFER_INVALID';end if;
 if source.balance<transfer_amount then raise exception 'INSUFFICIENT_ACCOUNT_BALANCE';end if;
 insert into money_transfers values(request_id,auth.uid(),source_id,destination_id,transfer_amount,transfer_on,transfer_note,now());
 return request_id;
end $$;
revoke all on function public.transfer_money(uuid,uuid,uuid,numeric,date,text) from public;
grant execute on function public.transfer_money(uuid,uuid,uuid,numeric,date,text) to authenticated;
drop function public.record_company_payment(uuid,uuid,numeric,date,uuid);
create or replace function public.record_company_payment(company_id uuid, selected_contract_id uuid, payment_amount numeric, payment_date date, request_id uuid, payment_account uuid)
returns void language plpgsql security invoker set search_path = public as $$
declare c public.contracts%rowtype; due numeric; existing public.company_payment_requests%rowtype;
begin
  if payment_account is null then raise exception 'ACCOUNT_REQUIRED';end if;
  if auth.uid() is null or selected_contract_id is null or payment_amount is null or payment_amount <= 0 or payment_amount <> round(payment_amount,2) or payment_date is null or request_id is null then raise exception 'Select a contract and enter a valid payment amount and date.'; end if;
  perform 1 from public.transportation_companies where id = company_id and owner_id = auth.uid() for update;
  if not found then raise exception 'Company not found.'; end if;
  select * into existing from public.company_payment_requests where id = request_id;
  if found then
    if existing.company_id <> company_id or existing.contract_id is distinct from selected_contract_id or existing.account_id is distinct from payment_account or existing.amount <> payment_amount or existing.record_date <> payment_date then raise exception 'Payment request has changed. Refresh and try again.'; end if;
    return;
  end if;
  select * into c from public.contracts where id = selected_contract_id and transportation_company_id = company_id and payment_responsibility = 'company' and finance_active and owner_id = auth.uid() for update;
  if not found then raise exception 'Select an active contract assigned to this company.'; end if;
  select greatest(coalesce(nullif(regexp_replace(coalesce(c.contract_data->>'total_amount_number','0'), '[^0-9.]', '', 'g'),'')::numeric,0) - c.discount_amount - coalesce(sum(amount),0),0)
    into due from public.finance_records where contract_id = c.id and record_type = 'collection' and owner_id = auth.uid();
  if payment_amount > due then raise exception 'Payment exceeds the selected contract remaining balance.'; end if;
  insert into public.finance_records(owner_id,record_type,contract_id,transportation_company_id,recipient_type,amount,record_date,account_id)
    values(auth.uid(),'collection',c.id,company_id,'company',payment_amount,payment_date,payment_account);
  insert into public.company_payment_requests(id,owner_id,company_id,contract_id,amount,record_date,account_id)
    values(request_id,auth.uid(),company_id,c.id,payment_amount,payment_date,payment_account);
end $$;

revoke all on function public.record_company_payment(uuid,uuid,numeric,date,uuid,uuid) from public;
grant execute on function public.record_company_payment(uuid,uuid,numeric,date,uuid,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
