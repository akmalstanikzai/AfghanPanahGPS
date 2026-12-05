begin;
create sequence public.sales_invoice_seq;
create table public.sales (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 invoice_number text not null unique default ('INV' || lpad(nextval('public.sales_invoice_seq')::text,7,'0')),
 sale_date date not null default current_date,
 customer_name text not null check(length(trim(customer_name))>0),
 company_name text not null default '', phone_number text not null check(length(trim(phone_number))>0),
 email text not null default '', address text not null default '',
 device_imei text not null, product_name text not null default '',
 quantity integer not null check(quantity>0), unit_price numeric(14,2) not null check(unit_price>=0),
 subtotal numeric(14,2) generated always as(quantity*unit_price) stored,
 issuer_name text not null check(length(trim(issuer_name))>0),
 issuer_phone text not null check(length(trim(issuer_phone))>0),
 issuer_email text not null default '', issuer_address text not null check(length(trim(issuer_address))>0),
 created_at timestamptz not null default now()
);
alter table public.sales enable row level security;
create policy "Read own sales" on public.sales for select to authenticated using(owner_id=auth.uid());
create policy "Create own sales" on public.sales for insert to authenticated with check(owner_id=auth.uid());
grant usage on sequence public.sales_invoice_seq to authenticated;
create index sales_owner_imei on public.sales(owner_id,device_imei);
create function public.validate_device_sale() returns trigger language plpgsql set search_path=public as $$
declare received numeric; allocated numeric; sold numeric; product text;
begin
 new.device_imei=trim(new.device_imei);
 perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text || ':' || new.device_imei,0));
 select coalesce(sum(quantity),0), max(trim(device_brand || ' ' || device_model)) into received,product from inventory_stock where owner_id=new.owner_id and kind='device' and trim(device_imei)=new.device_imei;
 select coalesce(sum(quantity),0) into allocated from (
 select quantity from branch_device_assignments where owner_id=new.owner_id and trim(device_imei)=new.device_imei
 union all select quantity from technician_device_assignments where owner_id=new.owner_id and trim(device_imei)=new.device_imei) a;
 select coalesce(sum(quantity),0) into sold from sales where owner_id=new.owner_id and device_imei=new.device_imei;
 if new.quantity > received-allocated-sold then raise exception 'INSUFFICIENT_DEVICE_STOCK'; end if;
 new.product_name=product;
 return new;
end; $$;
create trigger validate_device_sale before insert on public.sales for each row execute function public.validate_device_sale();
-- Existing assignment forms also respect devices already sold.
create function public.protect_sold_stock() returns trigger language plpgsql set search_path=public as $$
declare received numeric; allocated numeric; sold numeric;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text || ':' || trim(new.device_imei),0));
 select coalesce(sum(quantity),0) into sold from sales where owner_id=new.owner_id and device_imei=trim(new.device_imei);
 if sold=0 then return new; end if;
 select coalesce(sum(quantity),0) into received from inventory_stock where owner_id=new.owner_id and kind='device' and trim(device_imei)=trim(new.device_imei);
 select coalesce(sum(quantity),0) into allocated from (
 select quantity from branch_device_assignments where owner_id=new.owner_id and trim(device_imei)=trim(new.device_imei) and not(tg_table_name='branch_device_assignments' and id=new.id)
 union all select quantity from technician_device_assignments where owner_id=new.owner_id and trim(device_imei)=trim(new.device_imei) and not(tg_table_name='technician_device_assignments' and id=new.id)) a;
 if new.quantity>received-allocated-sold then raise exception 'INSUFFICIENT_DEVICE_STOCK'; end if;
 return new;
end; $$;
create trigger protect_sold_devices before insert or update on public.branch_device_assignments for each row execute function public.protect_sold_stock();
create trigger protect_sold_devices before insert or update on public.technician_device_assignments for each row execute function public.protect_sold_stock();
notify pgrst, 'reload schema';
commit;
