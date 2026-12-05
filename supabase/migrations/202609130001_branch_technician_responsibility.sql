-- A branch technician holds stock on behalf of the branch. No duplicate stock rows.
begin;
lock table public.contracts,public.finance_records,public.technician_device_assignments,public.technician_sim_assignments in share row exclusive mode;
alter table public.technician_device_assignments add column if not exists branch_id uuid references public.branches(id);
alter table public.technician_sim_assignments add column if not exists branch_id uuid references public.branches(id);
-- Preserve trigger states while correcting ownership of historical records only.
create temporary table ownership_trigger_states on commit drop as
select tgrelid::regclass as relation,tgname,tgenabled from pg_trigger where not tgisinternal and tgenabled<>'D'
and tgrelid in ('public.contracts'::regclass,'public.technician_device_assignments'::regclass,'public.technician_sim_assignments'::regclass);
do $$ declare r record;begin for r in select * from ownership_trigger_states loop execute format('alter table %s disable trigger %I',r.relation,r.tgname);end loop;end $$;
update public.technician_device_assignments a set branch_id=t.branch_id from public.technicians t where a.technician_id=t.id and a.owner_id=t.owner_id and a.branch_id is null and t.branch_id is not null;
update public.technician_sim_assignments a set branch_id=t.branch_id from public.technicians t where a.technician_id=t.id and a.owner_id=t.owner_id and a.branch_id is null and t.branch_id is not null;
update public.contracts c set branch_id=t.branch_id from public.technicians t where c.technician_id=t.id and c.owner_id=t.owner_id and c.branch_id is null and t.branch_id is not null;
update public.finance_records f set branch_id=c.branch_id,recipient_type='branch' from public.contracts c
where f.contract_id=c.id and f.owner_id=c.owner_id and f.record_type='collection' and c.branch_id is not null and c.payment_responsibility='assigned';
update public.finance_records f set branch_id=t.branch_id,recipient_type='branch' from public.technicians t where f.technician_id=t.id and f.owner_id=t.owner_id and f.contract_id is null and f.branch_id is null and f.record_type='collection' and f.recipient_type is distinct from 'company' and t.branch_id is not null;
do $$ declare r record;begin for r in select * from ownership_trigger_states loop execute format('alter table %s enable %s trigger %I',r.relation,case r.tgenabled when 'A' then 'always' when 'R' then 'replica' else '' end,r.tgname);end loop;end $$;
create or replace function public.set_technician_responsibility() returns trigger language plpgsql set search_path=public as $$
declare responsible_branch uuid;
begin
 if new.technician_id is null then return new;end if;
 -- Keep ownership snapshots when editing unrelated details later.
 if tg_op='UPDATE' then
  if new.technician_id is not distinct from old.technician_id and new.branch_id is not distinct from old.branch_id then return new;end if;
 end if;
 select t.branch_id into responsible_branch from public.technicians t where t.id=new.technician_id and t.owner_id=new.owner_id;
 if not found then raise exception 'Technician not found in this account.';end if;
 new.branch_id:=responsible_branch;
 return new;
end $$;
do $$ declare tab text;begin foreach tab in array array['contracts','technician_device_assignments','technician_sim_assignments'] loop
 execute format('drop trigger if exists aa_technician_responsibility on public.%I',tab);
 execute format('create trigger aa_technician_responsibility before insert or update on public.%I for each row execute function public.set_technician_responsibility()',tab);
end loop;end $$;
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
  if new.branch_id is not null then
   execute format('select $1+coalesce(sum(quantity),0) from public.%I where owner_id=$2 and branch_id=$3 and trim(%I)=$4','technician_'||k||'_assignments',case when k='device' then 'device_imei' else 'sim_number' end)
    into allocated using allocated,new.owner_id,new.branch_id,identifier;
  end if;
  select count(*) into used from contracts c where c.owner_id=new.owner_id and c.id<>new.id and is_stock_installation(c)
   and trim(coalesce(c.contract_data->>case when k='device' then 'imei' else 'sim_number' end,''))=identifier
   and (k='device' or (new.branch_id is not null and c.branch_id=new.branch_id) or (new.branch_id is null and c.branch_id is null and c.technician_id=new.technician_id));
  if allocated-used<1 then raise exception 'INSTALLATION_STOCK_UNAVAILABLE'; end if;
 end loop;
 return new;
end $$;
create or replace function public.validate_stock_assignment() returns trigger language plpgsql set search_path=public as $$
declare r record; k text; identifier text; received numeric; allocated numeric; sold numeric; used numeric; otherheld numeric; assignee uuid; oldidentifier text;
begin
 if tg_op='DELETE' then r:=old; else r:=new; end if;
 perform pg_advisory_xact_lock(hashtextextended(r.owner_id::text||':stock',0));
 k:=case when tg_table_name like '%device%' then 'device' else 'sim' end;
 identifier:=trim(case when k='device' then to_jsonb(r)->>'device_imei' else to_jsonb(r)->>'sim_number' end);
 if tg_op in ('UPDATE','DELETE') then
  oldidentifier:=trim(case when k='device' then to_jsonb(old)->>'device_imei' else to_jsonb(old)->>'sim_number' end);
  if exists(select 1 from contracts c where c.owner_id=old.owner_id and is_stock_installation(c) and trim(coalesce(c.contract_data->>case when k='device' then 'imei' else 'sim_number' end,''))=oldidentifier and (case when tg_table_name like 'branch_%' then c.branch_id=(to_jsonb(old)->>'branch_id')::uuid else c.technician_id=(to_jsonb(old)->>'technician_id')::uuid end)) then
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

notify pgrst,'reload schema';
commit;
