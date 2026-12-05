import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
test('saved reports are immutable and isolated by account',async()=>{const db=new PGlite();try{
 await db.exec(`create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select '11111111-1111-4111-8111-111111111111'::uuid$$;insert into auth.users values(auth.uid()),('22222222-2222-4222-8222-222222222222');`)
 await db.exec(await readFile('supabase/migrations/202609090003_reporting.sql','utf8'))
 await db.exec(`insert into generated_reports(report_type,snapshot) values('salary','{"summary":[["paid",100]]}');insert into generated_reports(owner_id,report_type,snapshot) values('22222222-2222-4222-8222-222222222222','expenses','{}');grant usage on schema public,auth to authenticated;grant select,insert,update,delete on generated_reports to authenticated;set role authenticated;`)
 assert.equal((await db.query('select * from generated_reports')).rows.length,1);await db.exec(`update generated_reports set snapshot='{}';delete from generated_reports;`);assert.equal((await db.query('select snapshot from generated_reports')).rows[0].snapshot.summary[0][1],100)
 await assert.rejects(db.exec(`insert into generated_reports(owner_id,report_type,snapshot) values('22222222-2222-4222-8222-222222222222','salary','{}')`),/row-level security/)
 }finally{await db.close()}})
