import test from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
test('new numbers advance beyond existing records and never replace them', async () => {
  const db = new PGlite()
  try {
    await db.exec("create sequence public.contract_number_sequence start 1083; create table public.contracts (id serial primary key, contract_number text unique default ('AP' || lpad(nextval('public.contract_number_sequence')::text,6,'0')), note text); insert into public.contracts(contract_number,note) values('AP001094','old contract')")
    await db.exec(await readFile('supabase/migrations/202609080002_contract_numbering.sql','utf8'))
    await db.exec("insert into public.contracts(contract_number,note) values('AP001094','new one'); insert into public.contracts(note) values('new two')")
    assert.deepEqual((await db.query('select contract_number,note from public.contracts order by id')).rows, [ { contract_number: 'AP001094', note: 'old contract' }, { contract_number: 'AP001095', note: 'new one' }, { contract_number: 'AP001096', note: 'new two' } ])
  } finally { await db.close() }
})
