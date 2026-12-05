begin;
create table public.technician_stock_returns (
 id uuid primary key, owner_id uuid not null references auth.users(id),
 technician_id uuid not null, branch_id uuid, assignment_id uuid not null,
 kind text not null check(kind in ('device','sim')), identifier text not null,
 quantity integer not null check(quantity>0), returned_on date not null,
 note text not null default '', assignment_snapshot jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.technician_stock_returns enable row level security;
create policy "Owners read stock returns" on public.technician_stock_returns for select to authenticated using(owner_id=auth.uid());
revoke all on public.technician_stock_returns from public,anon,authenticated;
grant select on public.technician_stock_returns to authenticated;
create index on public.technician_stock_returns(owner_id,technician_id,returned_on);

create function public.return_technician_stock(request_id uuid,assignment uuid,item_kind text,return_quantity integer,return_date date,return_note text default '')
returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare actor uuid:=auth.uid(); prior public.technician_stock_returns; source jsonb; table_name text; identifier text;
begin
 if actor is null then raise exception 'AUTH_REQUIRED';end if;
 if request_id is null or assignment is null or item_kind is null or item_kind not in ('device','sim') or return_quantity is null or return_quantity<1 or return_date is null or return_date>current_date or length(coalesce(return_note,''))>1000 then raise exception 'RETURN_INVALID';end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text||':stock',0));
 select * into prior from public.technician_stock_returns where id=request_id;
 if found then
  if prior.owner_id<>actor or (prior.assignment_id,prior.kind,prior.quantity,prior.returned_on,prior.note) is distinct from (assignment,item_kind,return_quantity,return_date,coalesce(return_note,'')) then raise exception 'RETURN_INVALID';end if;
  return prior.id;
 end if;
 table_name:='technician_'||item_kind||'_assignments';
 execute format('select to_jsonb(a) from public.%I a where id=$1 and owner_id=$2 for update',table_name) into source using assignment,actor;
 if source is null or return_quantity>(source->>'quantity')::integer or return_date<(source->>'assigned_on')::date then raise exception 'RETURN_INVALID';end if;
 identifier:=trim(source->>case when item_kind='device' then 'device_imei' else 'sim_number' end);
 -- Be conservative for shared identifiers: installed stock must never return to office.
 if exists(select 1 from public.contracts c where c.owner_id=actor and public.is_stock_installation(c)
 and trim(coalesce(c.contract_data->>case when item_kind='device' then 'imei' else 'sim_number' end,''))=identifier
 and (item_kind='device' or c.technician_id=(source->>'technician_id')::uuid or (source->>'branch_id' is not null and c.branch_id=(source->>'branch_id')::uuid))) then raise exception 'INSTALLATION_ASSIGNMENT_IN_USE';end if;
 if return_quantity=(source->>'quantity')::integer then
 execute format('delete from public.%I where id=$1 and owner_id=$2',table_name) using assignment,actor;
 else
 execute format('update public.%I set quantity=quantity-$3 where id=$1 and owner_id=$2',table_name) using assignment,actor,return_quantity;
 end if;
 -- Releasing the allocation restores office availability; do not add a purchase/receipt.
 insert into public.technician_stock_returns(id,owner_id,technician_id,branch_id,assignment_id,kind,identifier,quantity,returned_on,note,assignment_snapshot)
 values(request_id,actor,(source->>'technician_id')::uuid,(source->>'branch_id')::uuid,assignment,item_kind,identifier,return_quantity,return_date,coalesce(return_note,''),source);
 return request_id;
end $$;
revoke all on function public.return_technician_stock(uuid,uuid,text,integer,date,text) from public,anon;
grant execute on function public.return_technician_stock(uuid,uuid,text,integer,date,text) to authenticated;
notify pgrst,'reload schema';
commit;
