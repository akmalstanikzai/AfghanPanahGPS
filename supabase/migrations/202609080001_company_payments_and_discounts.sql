-- Internal accounting only. No changes to contract_data or document templates.
alter table public.contracts
  add column if not exists payment_responsibility text not null default 'assigned' check (payment_responsibility in ('assigned','company')),
  add column if not exists transportation_company_id uuid references public.transportation_companies(id) on delete restrict,
  add column if not exists discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  add column if not exists initial_payment numeric(14,2) not null default 0 check (initial_payment >= 0),
  add column if not exists finance_active boolean not null default true;
alter table public.finance_records add column if not exists transportation_company_id uuid references public.transportation_companies(id) on delete restrict;
alter table public.finance_records drop constraint if exists finance_records_recipient_type_check;
alter table public.finance_records add constraint finance_records_recipient_type_check check (recipient_type in ('branch','technician','company'));
create index if not exists contracts_company_finance_idx on public.contracts(owner_id, transportation_company_id) where finance_active;

create or replace function public.validate_contract_finance() returns trigger language plpgsql set search_path = public as $$
declare gross numeric; paid numeric; previous public.contracts%rowtype;
begin
  gross := coalesce(nullif(regexp_replace(coalesce(new.contract_data->>'total_amount_number','0'), '[^0-9.]', '', 'g'), '')::numeric, 0);
  if new.discount_amount > gross or new.initial_payment > gross - new.discount_amount then raise exception 'Discount or payment exceeds the contract total.'; end if;
  if new.payment_responsibility = 'company' then
    perform 1 from public.transportation_companies where id = new.transportation_company_id and owner_id = new.owner_id for update;
    if not found then raise exception 'Select a valid transportation company.'; end if;
  end if;
  if new.contract_data->>'history_action' = 'edit' and new.parent_contract_id is not null then
    select * into previous from public.contracts where id = new.parent_contract_id and owner_id = new.owner_id for update;
    if not found or not previous.finance_active then raise exception 'Edit the latest active contract version.'; end if;
    select coalesce(sum(amount),0) into paid from public.finance_records where contract_id = previous.id and record_type = 'collection';
    if paid > 0 and (new.payment_responsibility <> previous.payment_responsibility or new.transportation_company_id is distinct from previous.transportation_company_id or new.branch_id is distinct from previous.branch_id or new.technician_id is distinct from previous.technician_id) then
      raise exception 'Keep the same payment owner when editing a contract.';
    end if;
    if paid > gross - new.discount_amount then raise exception 'Discounted total cannot be less than payments already received.'; end if;
    new.initial_payment := 0;
  end if;
  return new;
end $$;
drop trigger if exists contracts_validate_finance on public.contracts;
create trigger contracts_validate_finance before insert on public.contracts for each row execute function public.validate_contract_finance();

create or replace function public.initialize_contract_finance() returns trigger language plpgsql set search_path = public as $$
begin
  if new.contract_data->>'history_action' = 'edit' and new.parent_contract_id is not null then
    update public.contracts set finance_active = false where id = new.parent_contract_id and owner_id = new.owner_id;
    update public.finance_records set contract_id = new.id where contract_id = new.parent_contract_id and owner_id = new.owner_id;
  elsif new.initial_payment > 0 then
    insert into public.finance_records(owner_id, record_type, contract_id, transportation_company_id, branch_id, technician_id, recipient_type, amount, record_date)
    values (new.owner_id, 'collection', new.id, new.transportation_company_id,
      case when new.payment_responsibility = 'assigned' then new.branch_id end,
      case when new.payment_responsibility = 'assigned' and new.branch_id is null then new.technician_id end,
      case when new.payment_responsibility = 'company' then 'company' when new.branch_id is not null then 'branch' else 'technician' end,
      new.initial_payment, current_date);
  end if;
  return new;
end $$;
drop trigger if exists contracts_initialize_finance on public.contracts;
create trigger contracts_initialize_finance after insert on public.contracts for each row execute function public.initialize_contract_finance();

-- One transaction, serialized per company, prevents partial saves and concurrent overpayments.
create table if not exists public.company_payment_requests (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users(id),
  company_id uuid not null references public.transportation_companies(id),
  amount numeric(14,2) not null,
  record_date date not null
);
alter table public.company_payment_requests enable row level security;
grant select, insert, update, delete on public.company_payment_requests to authenticated;
drop policy if exists "Users manage own company payment requests" on public.company_payment_requests;
create policy "Users manage own company payment requests" on public.company_payment_requests for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create or replace function public.record_company_payment(company_id uuid, payment_amount numeric, payment_date date, request_id uuid)
returns void language plpgsql security invoker set search_path = public as $$
declare c record; left_amount numeric := payment_amount; due numeric; existing public.company_payment_requests%rowtype;
begin
  if auth.uid() is null or payment_amount is null or payment_amount <= 0 or payment_amount <> round(payment_amount,2) or payment_date is null or request_id is null then raise exception 'Enter a valid payment amount and date.'; end if;
  perform 1 from public.transportation_companies where id = company_id and owner_id = auth.uid() for update;
  if not found then raise exception 'Company not found.'; end if;
  select * into existing from public.company_payment_requests where id = request_id;
  if found then
    if existing.company_id <> company_id or existing.amount <> payment_amount or existing.record_date <> payment_date then raise exception 'Payment request has changed. Refresh and try again.'; end if;
    return;
  end if;
  for c in select * from public.contracts where transportation_company_id = company_id and payment_responsibility = 'company' and finance_active and owner_id = auth.uid() order by created_at, id for update loop
    select greatest(coalesce(nullif(regexp_replace(coalesce(c.contract_data->>'total_amount_number','0'), '[^0-9.]', '', 'g'),'')::numeric,0) - c.discount_amount - coalesce(sum(amount),0),0)
      into due from public.finance_records where contract_id = c.id and record_type = 'collection' and owner_id = auth.uid();
    if due > 0 and left_amount > 0 then
      insert into public.finance_records(owner_id,record_type,contract_id,transportation_company_id,recipient_type,amount,record_date)
      values(auth.uid(),'collection',c.id,company_id,'company',least(due,left_amount),payment_date);
      left_amount := left_amount - least(due,left_amount);
    end if;
  end loop;
  if left_amount > 0 then raise exception 'Payment exceeds the company outstanding balance.'; end if;
  insert into public.company_payment_requests(id,owner_id,company_id,amount,record_date) values(request_id,auth.uid(),company_id,payment_amount,payment_date);
end $$;
revoke all on function public.record_company_payment(uuid,numeric,date,uuid) from public;
grant execute on function public.record_company_payment(uuid,numeric,date,uuid) to authenticated;
notify pgrst, 'reload schema';
