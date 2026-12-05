begin;
-- RLS protects rows, but a simple foreign key alone accepts another owner's UUID.
-- Validate all existing single-column links between tenant-owned public tables.
create or replace function public.enforce_reference_owner() returns trigger
language plpgsql security invoker set search_path = pg_catalog, public as $$
declare linked_id uuid; valid boolean;
begin
 linked_id := (to_jsonb(new)->>TG_ARGV[0])::uuid;
 if linked_id is null then return new; end if;
 execute format('select exists(select 1 from public.%I where %I=$1 and owner_id=$2)',TG_ARGV[1],TG_ARGV[2])
 into valid using linked_id,new.owner_id;
 if not valid then raise exception 'RELATED_RECORD_NOT_OWNED' using errcode='23514'; end if;
 return new;
end $$;
revoke all on function public.enforce_reference_owner() from public,anon,authenticated;

do $$
declare link record;
begin
 for link in
 select c.oid,c.conrelid::regclass as source_table,t.relname as target_table,a.attname as source_column,b.attname as target_column
 from pg_constraint c
 join pg_class s on s.oid=c.conrelid join pg_namespace sn on sn.oid=s.relnamespace
 join pg_class t on t.oid=c.confrelid join pg_namespace tn on tn.oid=t.relnamespace
 join pg_attribute a on a.attrelid=s.oid and a.attnum=c.conkey[1]
 join pg_attribute b on b.attrelid=t.oid and b.attnum=c.confkey[1]
 where c.contype='f' and sn.nspname='public' and tn.nspname='public'
 and cardinality(c.conkey)=1 and cardinality(c.confkey)=1
 and exists(select 1 from pg_attribute where attrelid=s.oid and attname='owner_id' and not attisdropped)
 and exists(select 1 from pg_attribute where attrelid=t.oid and attname='owner_id' and not attisdropped)
 loop
 execute format('drop trigger if exists %I on %s','zz_reference_owner_'||link.source_column,link.source_table);
 execute format('create trigger %I before insert or update on %s for each row execute function public.enforce_reference_owner(%L,%L,%L)',
 'zz_reference_owner_'||link.source_column,link.source_table,link.source_column,link.target_table,link.target_column);
 end loop;
end $$;
-- Prevent browser roles from creating objects used by security-definer routines.
revoke create on schema public from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
