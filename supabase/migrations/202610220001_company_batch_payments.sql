begin;

create table if not exists public.company_batch_payment_requests (
  id uuid primary key,
  owner_id uuid not null references auth.users(id),
  company_id uuid not null references public.transportation_companies(id),
  contract_ids uuid[] not null check(cardinality(contract_ids)>0),
  amount numeric(14,2) not null check(amount>0),
  record_date date not null,
  account_id uuid not null references public.money_accounts(id),
  created_at timestamptz not null default now()
);
alter table public.company_batch_payment_requests enable row level security;
revoke all on public.company_batch_payment_requests from public,anon,authenticated;

create or replace function public.record_company_payments(
  company_id uuid,
  selected_contract_ids uuid[],
  payment_amount numeric,
  payment_date date,
  request_id uuid,
  payment_account uuid
) returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare
  actor uuid:=auth.uid(); existing public.company_batch_payment_requests%rowtype;
  selected_count integer; total_due numeric:=0; left_amount numeric:=payment_amount;
  due numeric; allocation numeric; child_request uuid; item record;
begin
  if actor is null then raise exception 'AUTH_REQUIRED';end if;
  if company_id is null or selected_contract_ids is null or cardinality(selected_contract_ids)=0
    or payment_amount is null or payment_amount='NaN'::numeric or payment_amount<=0
    or payment_amount<>round(payment_amount,2) or payment_date is null or request_id is null or payment_account is null
  then raise exception 'Select contracts and enter a valid payment amount and date.';end if;
  select count(distinct id) into selected_count from unnest(selected_contract_ids) id;
  if selected_count<>cardinality(selected_contract_ids) then raise exception 'Select each contract only once.';end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text||':company-payment:'||company_id::text,0));
  select * into existing from public.company_batch_payment_requests where id=request_id;
  if found then
    if existing.owner_id<>actor or existing.company_id<>company_id or existing.contract_ids<>selected_contract_ids
      or existing.amount<>payment_amount or existing.record_date<>payment_date or existing.account_id<>payment_account
    then raise exception 'Payment request has changed. Refresh and try again.';end if;
    return;
  end if;
  perform 1 from public.transportation_companies where id=company_id and owner_id=actor;
  if not found then raise exception 'Company not found.';end if;
  select count(*) into selected_count from public.contracts c
   where c.id=any(selected_contract_ids) and c.owner_id=actor and c.transportation_company_id=company_id
   and c.payment_responsibility='company' and c.finance_active;
  if selected_count<>cardinality(selected_contract_ids) then raise exception 'Select active contracts assigned to this company.';end if;
  for item in select c.* from unnest(selected_contract_ids) with ordinality chosen(id,position)
   join public.contracts c on c.id=chosen.id order by chosen.position loop
    select greatest(coalesce(nullif(regexp_replace(coalesce(item.contract_data->>'total_amount_number','0'),'[^0-9.]','','g'),'')::numeric,0)
      -item.discount_amount-coalesce(sum(f.amount),0),0) into due
      from public.finance_records f where f.contract_id=item.id and f.record_type='collection' and f.owner_id=actor;
    total_due:=total_due+due;
  end loop;
  if payment_amount>total_due then raise exception 'Payment exceeds the selected contracts remaining balance.';end if;
  for item in select c.* from unnest(selected_contract_ids) with ordinality chosen(id,position)
   join public.contracts c on c.id=chosen.id order by chosen.position loop
    exit when left_amount<=0;
    select greatest(coalesce(nullif(regexp_replace(coalesce(item.contract_data->>'total_amount_number','0'),'[^0-9.]','','g'),'')::numeric,0)
      -item.discount_amount-coalesce(sum(f.amount),0),0) into due
      from public.finance_records f where f.contract_id=item.id and f.record_type='collection' and f.owner_id=actor;
    allocation:=least(left_amount,due);
    if allocation>0 then
      child_request=(substr(md5(request_id::text||':'||item.id::text),1,8)||'-'||substr(md5(request_id::text||':'||item.id::text),9,4)||'-4'||substr(md5(request_id::text||':'||item.id::text),14,3)||'-8'||substr(md5(request_id::text||':'||item.id::text),18,3)||'-'||substr(md5(request_id::text||':'||item.id::text),21,12))::uuid;
      perform public.record_company_payment(company_id,item.id,allocation,payment_date,child_request,payment_account);
      left_amount:=left_amount-allocation;
    end if;
  end loop;
  if left_amount<>0 then raise exception 'Payment exceeds the selected contracts remaining balance.';end if;
  insert into public.company_batch_payment_requests(id,owner_id,company_id,contract_ids,amount,record_date,account_id)
   values(request_id,actor,company_id,selected_contract_ids,payment_amount,payment_date,payment_account);
end $$;

revoke all on function public.record_company_payments(uuid,uuid[],numeric,date,uuid,uuid) from public,anon;
grant execute on function public.record_company_payments(uuid,uuid[],numeric,date,uuid,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
