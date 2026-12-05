-- Read-only audit. Run in Supabase SQL Editor; contains no client records or secrets.
select c.relname as table_name,c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' order by 1;

select p.proname as function_name,p.prosecdef as security_definer,p.proconfig as settings,
has_function_privilege('anon',p.oid,'EXECUTE') as anonymous_execute,
has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.prosecdef order by 1;

select name,public as publicly_readable from storage.buckets;

-- Counts only: existing cross-owner links are reported, never changed or deleted.
do $$
declare r record; bad bigint;
begin
 for r in
 select c.conrelid::regclass as source_table,c.confrelid::regclass as target_table,a.attname as source_column,b.attname as target_column
 from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
 join pg_attribute b on b.attrelid=c.confrelid and b.attnum=c.confkey[1]
 join pg_class s on s.oid=c.conrelid join pg_namespace n on n.oid=s.relnamespace
 where c.contype='f' and n.nspname='public' and cardinality(c.conkey)=1
 and exists(select 1 from pg_attribute where attrelid=c.conrelid and attname='owner_id' and not attisdropped)
 and exists(select 1 from pg_attribute where attrelid=c.confrelid and attname='owner_id' and not attisdropped)
 loop
 execute format('select count(*) from %s s join %s t on s.%I=t.%I where s.owner_id is distinct from t.owner_id',r.source_table,r.target_table,r.source_column,r.target_column) into bad;
 raise notice '% / %: % cross-owner links',r.source_table,r.source_column,bad;
 end loop;
end $$;
