-- Run after the inventory, unique-device, and purchase migrations.
begin;
alter table public.vendor_purchases add column if not exists sim_provider_name text;
alter table public.inventory_stock add column if not exists purchase_id uuid references public.vendor_purchases(id) on delete restrict;
create unique index if not exists inventory_stock_purchase_unique on public.inventory_stock(purchase_id) where purchase_id is not null;
create or replace function public.purchase_to_inventory() returns trigger language plpgsql set search_path=public as $$
begin
 if new.purchase_type='other' then return new; end if;
 if new.quantity<>trunc(new.quantity) or new.quantity<=0 then raise exception 'PURCHASE_STOCK_QUANTITY'; end if;
 if new.purchase_type='device' then
  if new.quantity<>1 then raise exception 'PURCHASE_DEVICE_QUANTITY'; end if;
  if exists(select 1 from public.inventory_stock where owner_id=new.owner_id and kind='device' and trim(device_imei)=trim(new.device_imei)) then raise exception 'PURCHASE_DEVICE_EXISTS'; end if;
  insert into public.inventory_stock(owner_id,purchase_id,kind,received_on,device_model,device_brand,device_imei,quantity)
  values(new.owner_id,new.id,'device',new.purchase_date,trim(new.device_model),trim(new.device_brand),trim(new.device_imei),1);
 elsif new.purchase_type='sim' then
  if nullif(trim(new.sim_provider_name),'') is null then raise exception 'PURCHASE_SIM_PROVIDER'; end if;
  insert into public.inventory_stock(owner_id,purchase_id,kind,received_on,sim_provider_name,sim_number,quantity)
  values(new.owner_id,new.id,'sim',new.purchase_date,trim(new.sim_provider_name),trim(new.sim_number),new.quantity::integer);
 end if;
 return new;
end; $$;
drop trigger if exists purchase_to_inventory on public.vendor_purchases;
create trigger purchase_to_inventory after insert on public.vendor_purchases for each row execute function public.purchase_to_inventory();
-- Keep a receipt tied to the same account and purchase details.
create or replace function public.validate_purchase_stock_link() returns trigger language plpgsql set search_path=public as $$
declare p public.vendor_purchases;
begin
 if tg_op='UPDATE' and old.purchase_id is not null and new.purchase_id is distinct from old.purchase_id then raise exception 'PURCHASE_STOCK_LINKED'; end if;
 if new.purchase_id is null then return new; end if;
 select * into p from public.vendor_purchases where id=new.purchase_id and owner_id=new.owner_id;
 if not found or p.purchase_type<>new.kind or p.purchase_date<>new.received_on or p.quantity<>new.quantity then raise exception 'PURCHASE_STOCK_LINKED'; end if;
 if new.kind='device' and (trim(p.device_imei) is distinct from trim(new.device_imei) or trim(p.device_model) is distinct from trim(new.device_model) or trim(p.device_brand) is distinct from trim(new.device_brand)) then raise exception 'PURCHASE_STOCK_LINKED'; end if;
 if new.kind='sim' and (trim(p.sim_number) is distinct from trim(new.sim_number) or trim(p.sim_provider_name) is distinct from trim(new.sim_provider_name)) then raise exception 'PURCHASE_STOCK_LINKED'; end if;
 return new;
end; $$;
drop trigger if exists validate_purchase_stock_link on public.inventory_stock;
create trigger validate_purchase_stock_link before insert or update on public.inventory_stock for each row execute function public.validate_purchase_stock_link();
create or replace function public.protect_purchase_stock_details() returns trigger language plpgsql set search_path=public as $$
begin
 if exists(select 1 from public.inventory_stock where purchase_id=old.id) and
 (new.owner_id,new.purchase_type,new.purchase_date,new.quantity,new.device_model,new.device_brand,new.device_imei,new.sim_provider_name,new.sim_number)
 is distinct from (old.owner_id,old.purchase_type,old.purchase_date,old.quantity,old.device_model,old.device_brand,old.device_imei,old.sim_provider_name,old.sim_number)
 then raise exception 'PURCHASE_STOCK_LINKED'; end if;
 return new;
end; $$;
drop trigger if exists protect_purchase_stock_details on public.vendor_purchases;
create trigger protect_purchase_stock_details before update on public.vendor_purchases for each row execute function public.protect_purchase_stock_details();
notify pgrst, 'reload schema';
commit;
