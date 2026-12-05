begin;
create sequence if not exists public.purchase_number_seq;
alter table public.vendor_purchases
  alter column vendor_id drop not null,
  add column purchase_code text not null default ('PUR' || lpad(nextval('public.purchase_number_seq')::text, 7, '0')),
  add column purchase_type text not null default 'other' check (purchase_type in ('device','sim','other')),
  add column purchase_date date not null default current_date,
  add column device_model text,
  add column device_brand text,
  add column device_imei text,
  add column sim_number text,
  add column other_expenses_per_device numeric(14,2) not null default 0 check (other_expenses_per_device >= 0),
  add column payment_method text check (payment_method in ('cash','sarafi','bank'));
update public.vendor_purchases set purchase_date = purchased_at::date;
alter table public.vendor_purchases drop column total_price;
alter table public.vendor_purchases add column total_price numeric(14,2) generated always as (quantity * (unit_price + other_expenses_per_device)) stored;
create unique index vendor_purchases_code_unique on public.vendor_purchases(purchase_code);
grant usage on sequence public.purchase_number_seq to authenticated;
alter table public.vendor_purchases add constraint purchase_details_required check (
 purchase_type = 'other' or (vendor_id is not null and (
 (purchase_type = 'device' and nullif(trim(device_model),'') is not null and nullif(trim(device_brand),'') is not null and nullif(trim(device_imei),'') is not null and payment_method is not null)
 or (purchase_type = 'sim' and nullif(trim(sim_number),'') is not null))));
create or replace function public.validate_purchase_vendor() returns trigger language plpgsql set search_path=public as $$
begin
 if new.vendor_id is not null and not exists (select 1 from public.vendors where id=new.vendor_id and owner_id=new.owner_id) then
 raise exception 'Vendor does not belong to this account';
 end if;
 return new;
end; $$;
create trigger validate_purchase_vendor before insert or update on public.vendor_purchases for each row execute function public.validate_purchase_vendor();
notify pgrst, 'reload schema';
commit;
