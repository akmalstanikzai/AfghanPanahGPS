-- One physical device per IMEI. Preserve every corrected original entry.
begin;
lock table public.inventory_stock in access exclusive mode;
create table public.inventory_device_corrections (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 original_record jsonb not null, correction_reason text not null, corrected_at timestamptz not null default now()
);
alter table public.inventory_device_corrections enable row level security;
create policy "Read own device corrections" on public.inventory_device_corrections for select to authenticated using(owner_id=auth.uid());
insert into public.inventory_device_corrections(owner_id,original_record,correction_reason)
select owner_id,to_jsonb(s),'Normalize quantity to one and consolidate repeated IMEI stock entries'
from public.inventory_stock s where kind='device' and (quantity<>1 or device_imei<>trim(device_imei) or exists(select 1 from public.inventory_stock d where d.owner_id=s.owner_id and d.kind='device' and trim(d.device_imei)=trim(s.device_imei) and d.id<>s.id));
-- The earliest receipt remains; duplicate originals are preserved above.
with ranked as (select id,row_number() over(partition by owner_id,trim(device_imei) order by received_on,created_at,id) as position from public.inventory_stock where kind='device')
delete from public.inventory_stock where id in(select id from ranked where position>1);
update public.inventory_stock set quantity=1,device_imei=trim(device_imei) where kind='device';
alter table public.inventory_stock add constraint inventory_device_quantity_one check(kind<>'device' or quantity=1);
create unique index inventory_device_imei_unique on public.inventory_stock(owner_id,trim(device_imei)) where kind='device';
-- Preserve historical sales and assignments, but require one unit on new writes.
create function public.require_single_device() returns trigger language plpgsql as $$
begin
 if new.quantity<>1 then raise exception 'One IMEI represents one device. Quantity must be 1.'; end if;
 return new;
end; $$;
create trigger single_device_sale before insert or update on public.sales for each row execute function public.require_single_device();
create trigger single_device_branch before insert or update on public.branch_device_assignments for each row execute function public.require_single_device();
create trigger single_device_technician before insert or update on public.technician_device_assignments for each row execute function public.require_single_device();
notify pgrst, 'reload schema';
commit;
