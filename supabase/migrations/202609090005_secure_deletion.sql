begin;
create table public.deletion_requests (
 request_id uuid primary key, owner_id uuid not null references auth.users(id) on delete cascade,
 table_name text not null, record_ids uuid[] not null, deleted_count integer not null, created_at timestamptz not null default now()
);
alter table public.deletion_requests enable row level security;
create function public.password_verified_delete(p_owner uuid,p_table text,p_ids uuid[],p_request uuid) returns integer
language plpgsql security definer set search_path=public,pg_temp as $$
declare allowed text[] := ARRAY['customers','transportation_companies','vendors','vendor_purchases','contracts','branches','technicians','employees','expenses','finance_records','inventory_stock','sales','generated_reports','branch_device_assignments','branch_sim_assignments','technician_device_assignments','technician_sim_assignments'];
 target regclass; reference record; found_link boolean; owned integer; prior public.deletion_requests; name text;
begin
 if p_table is null or p_ids is null or not(p_table=any(allowed)) or p_owner is null or p_request is null or cardinality(p_ids) not between 1 and 100 then raise exception 'INVALID_SELECTION'; end if;
 if cardinality(p_ids)<>(select count(distinct id) from unnest(p_ids) id) then raise exception 'INVALID_SELECTION'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into prior from public.deletion_requests where request_id=p_request;
 if found then
  if prior.owner_id<>p_owner or prior.table_name<>p_table or prior.record_ids<>p_ids then raise exception 'INVALID_SELECTION'; end if;
  return prior.deleted_count;
 end if;
 -- Serialize against related writes while checking references and deleting.
 for name in select unnest(allowed) order by 1 loop execute format('lock table public.%I in share row exclusive mode',name); end loop;
 execute format('select count(*) from public.%I where id=any($1) and owner_id=$2',p_table) into owned using p_ids,p_owner;
 if owned<>cardinality(p_ids) then raise exception 'RECORDS_CHANGED'; end if;
 target:=to_regclass('public.'||quote_ident(p_table));
 for reference in select c.conrelid::regclass as rel,a.attname as col from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1] where c.contype='f' and c.confrelid=target loop
  execute format('select exists(select 1 from %s where %I=any($1))',reference.rel,reference.col) into found_link using p_ids;
  if found_link then raise exception 'LINKED_RECORDS'; end if;
 end loop;
 -- Some older contract links are stored inside JSON rather than foreign keys.
 if p_table in ('customers','transportation_companies','technicians','branches') and exists(select 1 from public.contracts c cross join unnest(p_ids) as selected(record_id) where c.owner_id=p_owner and c.contract_data::text like '%'||selected.record_id::text||'%') then raise exception 'LINKED_RECORDS'; end if;
 if p_table='inventory_stock' and exists(
 select 1 from public.inventory_stock s where s.id=any(p_ids) and (
 (s.kind='device' and (exists(select 1 from public.sales x where x.owner_id=p_owner and trim(x.device_imei)=trim(s.device_imei)) or exists(select 1 from public.branch_device_assignments x where x.owner_id=p_owner and trim(x.device_imei)=trim(s.device_imei)) or exists(select 1 from public.technician_device_assignments x where x.owner_id=p_owner and trim(x.device_imei)=trim(s.device_imei)))) or
 (s.kind='sim' and (exists(select 1 from public.branch_sim_assignments x where x.owner_id=p_owner and trim(x.sim_number)=trim(s.sim_number)) or exists(select 1 from public.technician_sim_assignments x where x.owner_id=p_owner and trim(x.sim_number)=trim(s.sim_number)))))) then raise exception 'LINKED_RECORDS'; end if;
 execute format('delete from public.%I where id=any($1) and owner_id=$2',p_table) using p_ids,p_owner;
 insert into public.deletion_requests(request_id,owner_id,table_name,record_ids,deleted_count) values(p_request,p_owner,p_table,p_ids,owned);
 return owned;
end; $$;
revoke all on function public.password_verified_delete(uuid,text,uuid[],uuid) from public,anon,authenticated;
grant execute on function public.password_verified_delete(uuid,text,uuid[],uuid) to service_role;
revoke delete on public.customers from public,anon,authenticated;
revoke delete on public.transportation_companies from public,anon,authenticated;
revoke delete on public.vendors from public,anon,authenticated;
revoke delete on public.vendor_purchases from public,anon,authenticated;
revoke delete on public.contracts from public,anon,authenticated;
revoke delete on public.branches from public,anon,authenticated;
revoke delete on public.technicians from public,anon,authenticated;
revoke delete on public.employees from public,anon,authenticated;
revoke delete on public.expenses from public,anon,authenticated;
revoke delete on public.finance_records from public,anon,authenticated;
revoke delete on public.inventory_stock from public,anon,authenticated;
revoke delete on public.sales from public,anon,authenticated;
revoke delete on public.generated_reports from public,anon,authenticated;
revoke delete on public.branch_device_assignments from public,anon,authenticated;
revoke delete on public.branch_sim_assignments from public,anon,authenticated;
revoke delete on public.technician_device_assignments from public,anon,authenticated;
revoke delete on public.technician_sim_assignments from public,anon,authenticated;
notify pgrst, 'reload schema';
commit;
