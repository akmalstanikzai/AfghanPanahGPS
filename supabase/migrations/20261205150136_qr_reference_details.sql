-- Run after 20261204173215_qr_contract_details.sql.
-- Adds only the reference picture fields requested for public QR verification.
begin;
-- Match the application's net contract/branch obligation in integer cents.
create function qr_private.contract_due_cents(c public.contracts) returns numeric
language plpgsql stable security invoker set search_path = '' as $$
declare raw text; net numeric; b public.branches%rowtype; months integer; saved text; parsed numeric; prefix text; fixed numeric; pct numeric;
begin
  raw:=regexp_replace(coalesce(c.contract_data->>'total_amount_number',''),'[^0-9.]','','g');
  if raw !~ '^[0-9]+(\.[0-9]+)?$' then return null; end if;
  net:=greatest(round(raw::numeric*100)-round(coalesce(c.discount_amount,0)*100),0);
  if c.payment_responsibility='company' or c.branch_id is null then return net; end if;
  select * into b from public.branches where id=c.branch_id and owner_id=c.owner_id;
  if not found then return net; end if;
  saved:=c.contract_data->>'service_months';
  if saved is not null and length(btrim(saved)) between 1 and 30 then
    begin
      parsed:=btrim(saved)::numeric;
      if parsed>0 and parsed=trunc(parsed) and parsed<=2147483647 then months:=parsed::integer; end if;
    exception when invalid_text_representation or numeric_value_out_of_range then null;
    end;
  end if;
  if months is null then
    months:=(extract(year from c.expires_on)::integer-extract(year from c.starts_on)::integer)*12+extract(month from c.expires_on)::integer-extract(month from c.starts_on)::integer;
    if months<=0 then months:=case when c.contract_term_months>0 then c.contract_term_months else 12 end; end if;
  end if;
  prefix:=case when c.contract_operation='update' or c.contract_data->>'contract_type' in ('renewal','extension') or c.contract_data->>'history_action'='renewal' then 'update' else 'install' end;
  prefix:=prefix||case when months=12 then '_one_year' else '_six_month' end;
  fixed:=(to_jsonb(b)->>(prefix||'_amount'))::numeric;
  pct:=coalesce((to_jsonb(b)->>(prefix||'_percentage'))::numeric,0);
  return greatest(net-round(coalesce(fixed*100,net*pct/100)),0);
end $$;
revoke all on function qr_private.contract_due_cents(public.contracts) from public,anon,authenticated;

-- The same allocation rules as financeLedger.js: direct receipts first, then
-- group credits by contract creation order, never paying a later contract.
create function qr_private.contract_remaining(c public.contracts) returns numeric
language plpgsql stable security invoker set search_path = '' as $$
declare due jsonb:='{}'; credits jsonb:='[]'; item public.contracts%rowtype; r record; credit jsonb;
  total numeric; amount numeric; applied numeric; key text; owner_group uuid:=coalesce(c.branch_id,c.technician_id); branch_group boolean:=c.branch_id is not null;
begin
  total:=qr_private.contract_due_cents(c);
  if total is null then return null; end if;
  if c.payment_responsibility='company' or owner_group is null then
    return greatest(total-coalesce((select sum(round(f.amount*100)) from public.finance_records f where f.owner_id=c.owner_id and f.contract_id=c.id and f.record_type='collection'),0),0)/100;
  end if;
  for item in select x.* from public.contracts x where x.owner_id=c.owner_id and x.finance_active and x.payment_responsibility<>'company'
    and case when branch_group then x.branch_id=owner_group else x.branch_id is null and x.technician_id=owner_group end loop
    total:=qr_private.contract_due_cents(item);
    if total>0 then due:=jsonb_set(due,array[item.id::text],to_jsonb(total)); end if;
  end loop;
  if not (due ? c.id::text) then return 0; end if;
  for r in select f.*,x.id as linked_id,x.branch_id as linked_branch,x.technician_id as linked_technician,x.payment_responsibility as linked_responsibility,x.finance_active as linked_active
    from public.finance_records f left join public.contracts x on x.id=f.contract_id and x.owner_id=f.owner_id
    where f.owner_id=c.owner_id and f.record_type='collection' order by f.id loop
    if r.recipient_type='company' or r.linked_responsibility='company' or r.linked_active=false then continue; end if;
    if r.linked_id is not null then
      if (r.linked_branch is not null)<>branch_group or coalesce(r.linked_branch,r.linked_technician) is distinct from owner_group then continue; end if;
    else
      if (r.branch_id is not null)<>branch_group or coalesce(r.branch_id,r.technician_id) is distinct from owner_group then continue; end if;
    end if;
    amount:=round(r.amount*100);key:=r.contract_id::text;
    if due ? key then
      applied:=least(amount,(due->>key)::numeric);
      due:=jsonb_set(due,array[key],to_jsonb((due->>key)::numeric-applied));
      amount:=amount-applied;
    end if;
    if amount>0 then credits:=credits||jsonb_build_array(jsonb_build_object('amount',amount,'paid_at',r.created_at)); end if;
  end loop;
  for credit in select value from jsonb_array_elements(credits) loop
    amount:=(credit->>'amount')::numeric;
    for item in select x.* from public.contracts x where x.owner_id=c.owner_id and due ? x.id::text
      and x.created_at<=(credit->>'paid_at')::timestamptz order by x.created_at,x.id loop
      key:=item.id::text;applied:=least(amount,(due->>key)::numeric);
      due:=jsonb_set(due,array[key],to_jsonb((due->>key)::numeric-applied));amount:=amount-applied;
      exit when amount<=0;
    end loop;
  end loop;
  return (due->>c.id::text)::numeric/100;
end $$;
revoke all on function qr_private.contract_remaining(public.contracts) from public,anon,authenticated;

create or replace function qr_private.contract_details(qr_number text) returns jsonb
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
    'remaining_balance',qr_private.contract_remaining(c),
    'provider_address',nullif(btrim(c.contract_data->>'provider_address'),''),
    'device',jsonb_build_object('imei',nullif(btrim(c.contract_data->>'imei'),''),'model',coalesce(nullif(btrim(c.contract_data->>'device_type'),''),(select nullif(btrim(s.device_model),'') from public.inventory_stock s where s.owner_id=c.owner_id and s.kind='device' and btrim(s.device_imei)=btrim(c.contract_data->>'imei') order by s.id limit 1)),'sim_number',nullif(btrim(c.contract_data->>'sim_number'),'')),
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
create or replace function public.lookup_qr_contract(qr_number text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select qr_private.contract_details(qr_number)
$$;
revoke all on function public.lookup_qr_contract(text) from public,anon,authenticated;
grant execute on function public.lookup_qr_contract(text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
