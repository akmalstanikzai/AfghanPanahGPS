import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

test('attachment ownership, grants, contract deletion, and public QR term selection', async () => {
  const db = new PGlite()
  const owner = crypto.randomUUID(), other = crypto.randomUUID()
  const contract = crypto.randomUUID(), renewal = crypto.randomUUID(), foreign = crypto.randomUUID(), qr = crypto.randomUUID()
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.actor',true),'')::uuid$$;
      grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
      create schema qr_private; revoke all on schema qr_private from public;
      create table public.qr_codes(id uuid primary key, owner_id uuid, number text);
      create table public.contracts(id uuid primary key,owner_id uuid,qr_code_id uuid,contract_number text,
        finance_active boolean default true,starts_on date,created_at timestamptz default now());
      grant select on public.contracts to service_role;
      insert into auth.users values('${owner}'),('${other}');
      insert into qr_codes values('${qr}','${owner}','12345678');
      insert into contracts(id,owner_id,qr_code_id,contract_number,starts_on) values
        ('${contract}','${owner}','${qr}','CURRENT',current_date-10),
        ('${renewal}','${owner}','${qr}','FUTURE',current_date+20),
        ('${foreign}','${other}',null,'OTHER',current_date);`)
    await db.exec(readFileSync('supabase/migrations/20261209154809_contract_attachments.sql', 'utf8'))
    const add = async (contractId, ownerId, category) => {
      const id = crypto.randomUUID()
      return db.query(`insert into contract_attachments(id,owner_id,contract_id,category,file_name,content_type,size_bytes,object_key)
        values($1,$2,$3,$4,'document.pdf','application/pdf',100,$5) returning id`, [id, ownerId, contractId, category, `contracts/${ownerId}/${contractId}/${id}`])
    }
    await db.exec('set role service_role')
    const first = (await add(contract, owner, 'driving_license')).rows[0].id
    await add(renewal, owner, 'card')
    await add(foreign, other, 'notebook')
    await assert.rejects(add(foreign, owner, 'driver_picture'), /RELATED_RECORD_NOT_OWNED/)
    await assert.rejects(add(contract, owner, 'arbitrary'), /check constraint/)
    await assert.rejects(db.query('update contract_attachments set owner_id=$1 where id=$2', [other, first]), /permission denied/)
    const lookup = async number => (await db.query('select lookup_qr_attachments($1) as result', [number])).rows[0].result
    assert.equal((await lookup('12345678')).contract_number, 'CURRENT')
    assert.deepEqual((await lookup('12345678')).files.map(file => file.id), [first])
    for (const number of ['00000000','12345678 OR 1=1','99999999','123']) assert.equal(await lookup(number), null)
    await db.exec(`reset role;set test.actor='${owner}';set role authenticated`)
    assert.equal((await db.query('select * from contract_attachments')).rows.length, 2)
    await assert.rejects(add(contract, owner, 'card'), /permission denied/)
    await assert.rejects(db.query('delete from contract_attachments where id=$1', [first]), /permission denied/)
    await assert.rejects(lookup('12345678'), /permission denied/)
    await db.exec(`set test.actor='${other}'`)
    assert.equal((await db.query('select * from contract_attachments')).rows.length, 1)
    await db.exec('reset role;set role anon')
    await assert.rejects(db.query('select * from contract_attachments'), /permission denied/)
    await assert.rejects(lookup('12345678'), /permission denied/)
    await db.exec('reset role')
    await assert.rejects(db.query('delete from contracts where id=$1', [contract]), /foreign key constraint/)
    await db.query('update contracts set starts_on=current_date-1 where id=$1', [renewal])
    await db.exec('set role service_role')
    assert.equal((await lookup('12345678')).contract_number, 'FUTURE')
    assert.equal((await lookup('12345678')).files[0].category, 'card')
    await db.exec('reset role;update contracts set finance_active=false;set role service_role')
    assert.equal(await lookup('12345678'), null)
    await db.exec('reset role')
    await db.query('delete from contract_attachments where contract_id=$1', [contract])
    await db.query('delete from contracts where id=$1', [contract])
  } finally { await db.close() }
})
