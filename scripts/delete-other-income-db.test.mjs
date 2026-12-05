import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'

test('other-income deletion is limited to the signed-in owner and income type', async()=>{
 const db=new PGlite()
 try{
  await db.exec(`create role authenticated; create role anon; create schema auth;
   create function auth.uid() returns uuid language sql as $$select '11111111-1111-4111-8111-111111111111'::uuid$$;
   create table public.finance_records(id uuid primary key,owner_id uuid not null,record_type text not null);
   insert into public.finance_records values
    ('aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',auth.uid(),'income'),
    ('bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',auth.uid(),'salary'),
    ('cccccccc-cccc-4ccc-cccc-cccccccccccc','22222222-2222-4222-8222-222222222222','income');`)
  const migration=await readFile('supabase/migrations/202611110002_delete_other_income.sql','utf8')
  await db.exec(migration)
  await db.exec(migration)
  assert.equal((await db.query(`select has_function_privilege('anon','public.delete_other_income(uuid)','EXECUTE') as allowed`)).rows[0].allowed,false)
  await assert.rejects(db.exec(`select public.delete_other_income('bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb')`),/OTHER_INCOME_NOT_FOUND/)
  await assert.rejects(db.exec(`select public.delete_other_income('cccccccc-cccc-4ccc-cccc-cccccccccccc')`),/OTHER_INCOME_NOT_FOUND/)
  await db.exec(`select public.delete_other_income('aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa')`)
  assert.deepEqual((await db.query('select record_type from public.finance_records order by record_type')).rows.map(r=>r.record_type),['income','salary'])
 }finally{await db.close()}
})
