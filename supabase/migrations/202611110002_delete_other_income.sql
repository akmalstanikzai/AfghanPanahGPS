begin;

create or replace function public.delete_other_income(p_record_id uuid)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if auth.uid() is null or p_record_id is null then raise exception 'AUTH_REQUIRED'; end if;
  delete from public.finance_records
   where id=p_record_id and owner_id=auth.uid() and record_type='income';
  if not found then raise exception 'OTHER_INCOME_NOT_FOUND'; end if;
end $$;

revoke all on function public.delete_other_income(uuid) from public,anon,authenticated;
grant execute on function public.delete_other_income(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
