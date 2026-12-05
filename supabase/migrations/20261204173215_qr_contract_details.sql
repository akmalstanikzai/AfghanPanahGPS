-- Run after 20261204161816_qr_inventory.sql.
begin;
alter table public.contracts add column qr_code_id uuid references public.qr_codes(id) on delete restrict;
create index contracts_qr_code_idx on public.contracts(qr_code_id) where qr_code_id is not null;

create function public.validate_contract_qr() returns trigger
language plpgsql security invoker set search_path = pg_catalog, public as $$
begin
  if new.qr_code_id is null then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text || ':stock', 0));
  if not exists(select 1 from public.qr_codes q where q.id=new.qr_code_id and q.owner_id=new.owner_id) then
    raise exception 'RELATED_RECORD_NOT_OWNED' using errcode='23514';
  end if;
  if not new.finance_active then return new; end if;
  -- Ordinary edits retain their installed stock, including inactive staff records.
  if tg_op='UPDATE' then
    if (new.qr_code_id,new.owner_id,new.technician_id,new.branch_id,new.parent_contract_id,new.finance_active)
       is not distinct from (old.qr_code_id,old.owner_id,old.technician_id,old.branch_id,old.parent_contract_id,old.finance_active) then return new; end if;
  end if;
  if not exists(select 1 from public.technician_qr_assignments a
    join public.technicians t on t.id=a.technician_id and t.owner_id=a.owner_id
    where a.qr_code_id=new.qr_code_id and a.owner_id=new.owner_id and a.returned_on is null
    and case when new.technician_id is not null then a.technician_id=new.technician_id
             else new.branch_id is not null and t.branch_id=new.branch_id end) then
    raise exception 'QR_CONTRACT_ASSIGNEE' using errcode='23514';
  end if;
  -- A physical code may follow one renewal chain, but not a different vehicle,
  -- an unrelated contract, or a second renewal fork of an earlier contract.
  if exists(
    with recursive ancestors as (
      select id,parent_contract_id from public.contracts where id=new.parent_contract_id and owner_id=new.owner_id
      union
      select c.id,c.parent_contract_id from public.contracts c join ancestors a on c.id=a.parent_contract_id where c.owner_id=new.owner_id
    )
    select 1 from public.contracts c where c.qr_code_id=new.qr_code_id and c.finance_active and c.id<>new.id
      and not exists(select 1 from ancestors a where a.id=c.id)
  ) then raise exception 'QR_CONTRACT_CONFLICT' using errcode='23514'; end if;
  return new;
end $$;
revoke all on function public.validate_contract_qr() from public,anon,authenticated;
create trigger contracts_validate_qr before insert or update on public.contracts
  for each row execute function public.validate_contract_qr();

create function public.protect_linked_qr_stock() returns trigger
language plpgsql security invoker set search_path = pg_catalog, public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text || ':stock', 0));
  if exists(select 1 from public.contracts c where c.qr_code_id=new.qr_code_id and c.owner_id=new.owner_id and c.finance_active)
     and (tg_op='INSERT' or new.returned_on is not null) then
    raise exception 'QR_CONTRACT_IN_USE' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function public.protect_linked_qr_stock() from public,anon,authenticated;
create trigger qr_contract_stock before insert or update on public.technician_qr_assignments
  for each row execute function public.protect_linked_qr_stock();

-- Deliberately public lookup requested for the printed QR codes. This is the
-- only anonymous read path: one exact number, explicit fields, no raw JSON,
-- internal IDs, financials, GPS/SIM identifiers, or staff/account information.
-- Keep the privileged reader outside the schemas exposed by the Data API.
create schema if not exists qr_private;
revoke all on schema qr_private from public;
grant usage on schema qr_private to anon,authenticated;
create function qr_private.contract_details(qr_number text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'number',q.number,'contract_number',c.contract_number,
    'starts_on',c.starts_on,'expires_on',c.expires_on,
    'as_of',(now() at time zone 'Asia/Kabul')::date,
    'status',case when c.status='renewed' then 'inactive'
                  when c.expires_on<(now() at time zone 'Asia/Kabul')::date or c.status='expired' then 'expired'
                  when c.starts_on>(now() at time zone 'Asia/Kabul')::date then 'pending' else 'active' end,
    'remaining_days',case when c.status in ('renewed','expired') then 0 else greatest(c.expires_on-greatest(c.starts_on,(now() at time zone 'Asia/Kabul')::date),0) end,
    'days_until_start',greatest(c.starts_on-(now() at time zone 'Asia/Kabul')::date,0),
    'owner',jsonb_build_object('name',c.contract_data->>'owner_name','phone',c.contract_data->>'owner_phone','nid',c.contract_data->>'nid','address',c.contract_data->>'owner_address'),
    'driver',jsonb_build_object('name',c.contract_data->>'driver_name','phone',c.contract_data->>'driver_phone','route',c.contract_data->>'driver_route','terminal',c.contract_data->>'driver_terminal'),
    'company',jsonb_build_object('name',c.contract_data->>'company_name','owner',c.contract_data->>'company_owner','phone',c.contract_data->>'company_phone','address',c.contract_data->>'company_address'),
    'vehicle',jsonb_build_object('plate_number',c.contract_data->>'plate_number','plate_issue',c.contract_data->>'plate_issue','type',c.contract_data->>'vehicle_type','model',c.contract_data->>'vehicle_model','color',c.contract_data->>'vehicle_color','capacity',c.contract_data->>'capacity','chassis_number',c.contract_data->>'chassis_number')
  )
  from public.qr_codes q join public.contracts c on c.qr_code_id=q.id and c.owner_id=q.owner_id
  where qr_number ~ '^[1-9][0-9]{7}$' and q.number=qr_number and c.finance_active
  -- Prefer the most recent term already started. A future renewal must not
  -- hide today's valid term. If all terms are future, show the nearest one.
  order by case when c.starts_on<=(now() at time zone 'Asia/Kabul')::date then 0 else 1 end,
    case when c.starts_on<=(now() at time zone 'Asia/Kabul')::date then c.starts_on end desc,
    case when c.starts_on>(now() at time zone 'Asia/Kabul')::date then c.starts_on end asc,
    c.created_at desc,c.id
  limit 1
$$;
revoke all on function qr_private.contract_details(text) from public,anon,authenticated;
grant execute on function qr_private.contract_details(text) to anon,authenticated;
create function public.lookup_qr_contract(qr_number text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select qr_private.contract_details(qr_number)
$$;
revoke all on function public.lookup_qr_contract(text) from public,anon,authenticated;
grant execute on function public.lookup_qr_contract(text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
