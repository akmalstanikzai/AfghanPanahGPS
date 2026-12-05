-- Company receipts must identify one contract; never spread across contracts.
alter table public.company_payment_requests add column if not exists contract_id uuid references public.contracts(id);
drop function if exists public.record_company_payment(uuid,numeric,date,uuid);
create or replace function public.record_company_payment(company_id uuid, selected_contract_id uuid, payment_amount numeric, payment_date date, request_id uuid)
returns void language plpgsql security invoker set search_path = public as $$
declare c public.contracts%rowtype; due numeric; existing public.company_payment_requests%rowtype;
begin
  if auth.uid() is null or selected_contract_id is null or payment_amount is null or payment_amount <= 0 or payment_amount <> round(payment_amount,2) or payment_date is null or request_id is null then raise exception 'Select a contract and enter a valid payment amount and date.'; end if;
  perform 1 from public.transportation_companies where id = company_id and owner_id = auth.uid() for update;
  if not found then raise exception 'Company not found.'; end if;
  select * into existing from public.company_payment_requests where id = request_id;
  if found then
    if existing.company_id <> company_id or existing.contract_id is distinct from selected_contract_id or existing.amount <> payment_amount or existing.record_date <> payment_date then raise exception 'Payment request has changed. Refresh and try again.'; end if;
    return;
  end if;
  select * into c from public.contracts where id = selected_contract_id and transportation_company_id = company_id and payment_responsibility = 'company' and finance_active and owner_id = auth.uid() for update;
  if not found then raise exception 'Select an active contract assigned to this company.'; end if;
  select greatest(coalesce(nullif(regexp_replace(coalesce(c.contract_data->>'total_amount_number','0'), '[^0-9.]', '', 'g'),'')::numeric,0) - c.discount_amount - coalesce(sum(amount),0),0)
    into due from public.finance_records where contract_id = c.id and record_type = 'collection' and owner_id = auth.uid();
  if payment_amount > due then raise exception 'Payment exceeds the selected contract remaining balance.'; end if;
  insert into public.finance_records(owner_id,record_type,contract_id,transportation_company_id,recipient_type,amount,record_date)
    values(auth.uid(),'collection',c.id,company_id,'company',payment_amount,payment_date);
  insert into public.company_payment_requests(id,owner_id,company_id,contract_id,amount,record_date)
    values(request_id,auth.uid(),company_id,c.id,payment_amount,payment_date);
end $$;
revoke all on function public.record_company_payment(uuid,uuid,numeric,date,uuid) from public;
grant execute on function public.record_company_payment(uuid,uuid,numeric,date,uuid) to authenticated;
notify pgrst, 'reload schema';
