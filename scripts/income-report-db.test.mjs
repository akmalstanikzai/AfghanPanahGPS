import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

test('income report migration permits saving income snapshots while retaining existing report types', async () => {
  const db = new PGlite()
  try {
    await db.exec(`create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql as $$select '11111111-1111-4111-8111-111111111111'::uuid$$; insert into auth.users values(auth.uid());`)
    await db.exec(await readFile('supabase/migrations/202609090003_reporting.sql', 'utf8'))
    const migration = await readFile('supabase/migrations/202611110001_income_report_type.sql', 'utf8')
    await db.exec(migration)
    await db.exec(migration)
    await db.exec(`insert into public.generated_reports(report_type,snapshot) values ('income','{}'),('installations','{}');`)
    assert.equal((await db.query('select count(*)::int as count from public.generated_reports')).rows[0].count, 2)
    await assert.rejects(db.exec(`insert into public.generated_reports(report_type,snapshot) values ('invalid','{}');`), /check constraint/)
  } finally {
    await db.close()
  }
})
