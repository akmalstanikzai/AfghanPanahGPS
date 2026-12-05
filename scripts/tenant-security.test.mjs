import test from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'

test('RLS and reference guards isolate two users, including edits and anonymous access',async()=>{
 const db=new PGlite();
 const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
 try {
 await db.exec(`create role authenticated;create role anon;create schema auth;
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated,anon;
 create table parents(id uuid primary key,owner_id uuid not null);
 create table children(id uuid primary key,owner_id uuid not null,parent_id uuid references parents(id));
 alter table parents enable row level security;alter table children enable row level security;
 create policy own_parent on parents to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
 create policy own_child on children to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
 grant select,insert,update,delete on parents,children to authenticated;grant select on parents,children to anon;
 insert into parents values('${a}','${a}'),('${b}','${b}');`);
 const sql=readFileSync('supabase/migrations/202609160001_tenant_reference_security.sql','utf8');
 await db.exec(sql);await db.exec(sql);
 await db.exec(`set role authenticated;set request.jwt.claim.sub='${a}'`);
 assert.equal((await db.query('select * from parents')).rows.length,1);
 await assert.rejects(db.exec(`insert into children values(gen_random_uuid(),'${a}','${b}')`),/RELATED_RECORD_NOT_OWNED/);
 await db.exec(`insert into children values('${a}','${a}','${a}')`);
 await assert.rejects(db.exec(`update children set parent_id='${b}'`),/RELATED_RECORD_NOT_OWNED/);
 await assert.rejects(db.exec(`insert into parents values(gen_random_uuid(),'${b}')`),/row-level security/);
 await assert.rejects(db.exec('create table public.attacker_object(id int)'),/permission denied/);
 await db.exec(`set request.jwt.claim.sub='${b}'`);
 assert.equal((await db.query('select * from children')).rows.length,0);
 assert.equal((await db.query(`delete from children where id='${a}' returning id`)).rows.length,0);
 await db.exec('reset role;set role anon');
 assert.equal((await db.query('select * from parents')).rows.length,0);
 } finally {await db.close()}
})

test('complete migration chain installs ownership guards and RLS on every business table',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role authenticated;create role anon;create role service_role;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select null::uuid$$;`);
 for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())
 await db.exec(readFileSync('supabase/migrations/'+file,'utf8').replace(/create extension if not exists pgcrypto;/gi,''));
 assert.equal(Number((await db.query("select count(*) from pg_trigger where tgname like 'zz_reference_owner_%'")).rows[0].count),34);
 assert.deepEqual((await db.query("select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity")).rows,[]);
 assert.equal((await db.query("select has_function_privilege('authenticated','public.password_verified_delete(uuid,text,uuid[],uuid)','EXECUTE') as allowed")).rows[0].allowed,false);
 }finally{await db.close()}
})
