import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const migration = readFileSync('supabase/migrations/20261204161816_qr_inventory.sql', 'utf8')
test('saved QR inventory isolates accounts, assigns atomically, and returns stock with immutable history', async () => {
  const db = new PGlite()
  const owner = crypto.randomUUID(), other = crypto.randomUUID(), tech = crypto.randomUUID(), otherTech = crypto.randomUUID(), inactive = crypto.randomUUID()
  try {
    await db.exec(`create role authenticated; create role anon; create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.actor',true),'')::uuid$$;
      grant usage on schema auth to authenticated,anon;
      create table public.technicians(id uuid primary key,owner_id uuid,status text);
      alter table public.technicians enable row level security;
      create policy own_technicians on public.technicians to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
      grant select,update on public.technicians to authenticated;
      insert into auth.users values('${owner}'),('${other}');
      insert into public.technicians values('${tech}','${owner}','active'),('${otherTech}','${other}','active'),('${inactive}','${owner}','inactive');`)
    await db.exec(migration)
    await db.exec(`set role authenticated;set test.actor='${owner}';`)
    const create = number => db.query('insert into qr_codes(number,url) values($1,$2) returning *', [number, `https://example.vercel.app/scan/${number}`])
    const qr = (await create('12345678')).rows[0]
    assert.equal(qr.owner_id, owner)
    await assert.rejects(create('12345678'), /unique constraint/)
    await assert.rejects(create('01234567'), /check constraint/)
    await assert.rejects(db.query("insert into qr_codes(number,url) values('12345679','https://example.vercel.app/scan/99999999')"), /check constraint/)
    await assert.rejects(db.query('update qr_codes set number=$1 where id=$2', ['12345679', qr.id]), /permission denied/)
    const assign = (qrId, technicianId = tech) => db.query('insert into technician_qr_assignments(qr_code_id,technician_id) values($1,$2) returning *', [qrId, technicianId])
    await assert.rejects(assign(qr.id, otherTech), /QR_TECHNICIAN_UNAVAILABLE/)
    await assert.rejects(assign(qr.id, inactive), /QR_TECHNICIAN_UNAVAILABLE/)
    const assignment = (await assign(qr.id)).rows[0]
    await assert.rejects(assign(qr.id), /unique constraint/)
    const second = (await create('23456789')).rows[0]
    await assert.rejects(db.query('insert into technician_qr_assignments(qr_code_id,technician_id) values($1,$3),($2,$3)', [second.id, qr.id, tech]), /unique constraint/)
    assert.equal((await db.query('select * from technician_qr_assignments where qr_code_id=$1', [second.id])).rows.length, 0, 'failed batch must not partially assign')
    await assert.rejects(db.query("update technician_qr_assignments set returned_on=(now() at time zone 'Asia/Kabul')::date+1 where id=$1", [assignment.id]), /QR_DATE_INVALID/)
    await assert.rejects(db.query('update technician_qr_assignments set technician_id=$1', [otherTech]), /permission denied/)
    await db.exec(`set test.actor='${other}'`)
    assert.equal((await db.query('select * from qr_codes')).rows.length, 0)
    assert.equal((await db.query('select * from technician_qr_assignments')).rows.length, 0)
    await assert.rejects(assign(qr.id, otherTech), /RELATED_RECORD_NOT_OWNED/)
    assert.equal((await db.query('update technician_qr_assignments set returned_on=current_date returning id')).rows.length, 0)
    await db.exec(`set test.actor='${owner}'`)
    await db.query("update technician_qr_assignments set returned_on=(now() at time zone 'Asia/Kabul')::date where id=$1", [assignment.id])
    assert.equal((await db.query('select * from technician_qr_assignments where returned_on is null')).rows.length, 0)
    await assert.rejects(db.query('update technician_qr_assignments set returned_on=null where id=$1', [assignment.id]), /QR_ASSIGNMENT_IMMUTABLE/)
    const next = (await assign(qr.id)).rows[0]
    assert.notEqual(next.id, assignment.id)
    assert.equal((await db.query('select * from technician_qr_assignments')).rows.length, 2)
    await assert.rejects(db.exec('delete from technician_qr_assignments'), /permission denied/)
    await db.exec('reset role;set role anon;')
    await assert.rejects(db.exec('select * from qr_codes'), /permission denied/)
    await assert.rejects(db.exec('select * from technician_qr_assignments'), /permission denied/)
    await assert.rejects(db.exec("insert into qr_codes(number,url) values('45678901','https://example.vercel.app/scan/45678901')"), /permission denied/)
  } finally { await db.close() }
})
