begin;
create or replace function public.is_stock_installation(c public.contracts) returns boolean language sql immutable as $$
 select coalesce(c.finance_active,true) and coalesce(c.contract_operation,'installation')<>'update'
 and coalesce(c.contract_data->>'contract_type','new') not in ('renewal','extension')
 and coalesce(c.contract_data->>'history_action','new')<>'renewal'
$$;
create or replace function public.validate_installation_stock() returns trigger language plpgsql set search_path=public as $$
declare k text; identifier text; allocated numeric; used numeric; table_name text; assignee uuid; owner_column text;
begin
 if not is_stock_installation(new) then return new; end if;
 if tg_op='UPDATE' then
  if is_stock_installation(old) and (new.owner_id,new.branch_id,new.technician_id,new.contract_data->>'imei',new.contract_data->>'sim_number') is not distinct from (old.owner_id,old.branch_id,old.technician_id,old.contract_data->>'imei',old.contract_data->>'sim_number') then return new; end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text||':stock',0));
 assignee:=coalesce(new.branch_id,new.technician_id);
 if assignee is null then raise exception 'INSTALLATION_STOCK_OWNER'; end if;
 owner_column:=case when new.branch_id is not null then 'branch_id' else 'technician_id' end;
 foreach k in array array['device','sim'] loop
  identifier:=trim(coalesce(new.contract_data->>case when k='device' then 'imei' else 'sim_number' end,''));
  if identifier='' then raise exception 'INSTALLATION_STOCK_IDENTIFIERS'; end if;
  if not exists(select 1 from inventory_stock s where s.owner_id=new.owner_id and s.kind=k and trim(case when k='device' then s.device_imei else s.sim_number end)=identifier) then raise exception 'INSTALLATION_STOCK_MISSING'; end if;
  table_name:=case when new.branch_id is not null then 'branch_' else 'technician_' end||k||'_assignments';
  execute format('select coalesce(sum(quantity),0) from public.%I where owner_id=$1 and %I=$2 and trim(%I)=$3',table_name,owner_column,case when k='device' then 'device_imei' else 'sim_number' end) into allocated using new.owner_id,assignee,identifier;
  select count(*) into used from contracts c where c.owner_id=new.owner_id and c.id<>new.id and is_stock_installation(c)
   and trim(coalesce(c.contract_data->>case when k='device' then 'imei' else 'sim_number' end,''))=identifier
   and (k='device' or (new.branch_id is not null and c.branch_id=new.branch_id) or (new.branch_id is null and c.branch_id is null and c.technician_id=new.technician_id));
  if allocated-used<1 then raise exception 'INSTALLATION_STOCK_UNAVAILABLE'; end if;
 end loop;
 return new;
end $$;
drop trigger if exists zz_contract_installation_stock on public.contracts;
create trigger zz_contract_installation_stock before insert or update on public.contracts for each row execute function public.validate_installation_stock();
create or replace function public.validate_stock_assignment() returns trigger language plpgsql set search_path=public as $$
declare r record; k text; identifier text; received numeric; allocated numeric; sold numeric; used numeric; otherheld numeric; assignee uuid; oldidentifier text;
begin
 if tg_op='DELETE' then r:=old; else r:=new; end if;
 perform pg_advisory_xact_lock(hashtextextended(r.owner_id::text||':stock',0));
 k:=case when tg_table_name like '%device%' then 'device' else 'sim' end;
 identifier:=trim(case when k='device' then to_jsonb(r)->>'device_imei' else to_jsonb(r)->>'sim_number' end);
 if tg_op in ('UPDATE','DELETE') then
  oldidentifier:=trim(case when k='device' then to_jsonb(old)->>'device_imei' else to_jsonb(old)->>'sim_number' end);
  if exists(select 1 from contracts c where c.owner_id=old.owner_id and is_stock_installation(c) and trim(coalesce(c.contract_data->>case when k='device' then 'imei' else 'sim_number' end,''))=oldidentifier and (case when tg_table_name like 'branch_%' then c.branch_id=(to_jsonb(old)->>'branch_id')::uuid else c.branch_id is null and c.technician_id=(to_jsonb(old)->>'technician_id')::uuid end)) then
   raise exception 'INSTALLATION_ASSIGNMENT_IN_USE';
  end if;
 end if;
 if tg_op='DELETE' then return old; end if;
 if k='device' then
  select coalesce(sum(quantity),0) into received from inventory_stock where owner_id=r.owner_id and kind='device' and trim(device_imei)=identifier;
  select coalesce(sum(quantity),0) into allocated from (select id,quantity from branch_device_assignments where owner_id=r.owner_id and trim(device_imei)=identifier union all select id,quantity from technician_device_assignments where owner_id=r.owner_id and trim(device_imei)=identifier) a where a.id<>r.id;
  select coalesce(sum(quantity),0) into sold from sales where owner_id=r.owner_id and trim(device_imei)=identifier;
 else
  select coalesce(sum(quantity),0) into received from inventory_stock where owner_id=r.owner_id and kind='sim' and trim(sim_number)=identifier;
  select coalesce(sum(quantity),0) into allocated from (select id,quantity from branch_sim_assignments where owner_id=r.owner_id and trim(sim_number)=identifier union all select id,quantity from technician_sim_assignments where owner_id=r.owner_id and trim(sim_number)=identifier) a where a.id<>r.id;
  sold:=0;
 end if;
 if received-allocated-sold<r.quantity then raise exception 'ASSIGNMENT_STOCK_UNAVAILABLE'; end if;
 return new;
end $$;
do $$ declare t text; begin foreach t in array array['branch_device_assignments','branch_sim_assignments','technician_device_assignments','technician_sim_assignments'] loop
 execute format('drop trigger if exists stock_assignment_available on public.%I',t);
 execute format('create trigger stock_assignment_available before insert or update or delete on public.%I for each row execute function public.validate_stock_assignment()',t);
end loop; end $$;
-- Use the same account lock for sales and assignments to prevent simultaneous allocation.
create or replace function public.lock_stock_sale() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text||':stock',0)); return new; end $$;
drop trigger if exists aa_stock_sale_lock on public.sales;
create trigger aa_stock_sale_lock before insert or update on public.sales for each row execute function public.lock_stock_sale();
notify pgrst,'reload schema';
commit;
