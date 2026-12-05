import test from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
test('saved report updates keep one row and cannot update another account',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql as $$select '11111111-1111-1111-1111-111111111111'::uuid$$; insert into auth.users values ('11111111-1111-1111-1111-111111111111'),('22222222-2222-2222-2222-222222222222');`)
 await db.exec(await readFile('supabase/migrations/202609090003_reporting.sql','utf8'))
 const migration=await readFile('supabase/migrations/202609100001_update_saved_reports.sql','utf8');await db.exec(migration);await db.exec(migration)
 await db.exec(`grant usage on schema public,auth to authenticated; grant select,insert on public.generated_reports to authenticated; insert into generated_reports(id,owner_id,report_type,snapshot) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','11111111-1111-1111-1111-111111111111','ministry','{}'),('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','22222222-2222-2222-2222-222222222222','ministry','{}'); set role authenticated;`)
 const updated=await db.query(`update generated_reports set snapshot='{"corrected":true}' where id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning id`);assert.equal(updated.rows.length,1)
 const blocked=await db.query(`update generated_reports set snapshot='{"corrected":true}' where id='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' returning id`);assert.equal(blocked.rows.length,0)
 await db.exec('reset role');assert.equal((await db.query('select count(*)::int as count from generated_reports')).rows[0].count,2)
 }finally{await db.close()}
})
