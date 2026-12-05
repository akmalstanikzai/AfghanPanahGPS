begin;
-- Save the authoritative model for future contracts and edits. Do not rewrite historical finances.
create or replace function public.set_contract_device_model() returns trigger
language plpgsql security invoker set search_path=pg_catalog,public as $$
declare model text; stock_id uuid; matches integer; identifier text:=trim(coalesce(new.contract_data->>'imei',''));
begin
 select count(*),min(s.device_model),min(s.id::text)::uuid into matches,model,stock_id
 from public.inventory_stock s where s.owner_id=new.owner_id and s.kind='device' and trim(s.device_imei)=identifier;
 if identifier<>'' and matches=1 and nullif(trim(model),'') is not null then
 new.contract_data:=new.contract_data||jsonb_build_object('device_type',trim(model),'device_inventory_id',stock_id,'device_model_imei',identifier);
 else
 new.contract_data:=new.contract_data||jsonb_build_object('device_type','','device_inventory_id',null,'device_model_imei',null);
 end if;
 return new;
end $$;
revoke all on function public.set_contract_device_model() from public,anon,authenticated;
create trigger aa_contract_device_model before insert or update of contract_data,owner_id on public.contracts for each row execute function public.set_contract_device_model();
notify pgrst,'reload schema';
commit;
