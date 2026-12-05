import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
const user = '11111111-1111-4111-8111-111111111111'
const company = '22222222-2222-4222-8222-222222222222'
const branch = '33333333-3333-4333-8333-333333333333'
const first = '44444444-4444-4444-8444-444444444444'
const second = '55555555-5555-4555-8555-555555555555'
const request = '66666666-6666-4666-8666-666666666666'
test('PostgreSQL company accounting migration and payment transactions', async t => {
  const db = new PGlite()
  try {
    await db.exec(`create schema auth; create role authenticated;
      create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''test.user'',true),'''')::uuid';
      create table auth.users(id uuid primary key);
      create table public.transportation_companies(id uuid primary key, owner_id uuid not null);
      create table public.contracts(id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid(), contract_number text, contract_data jsonb not null default '{}', branch_id uuid, technician_id uuid, parent_contract_id uuid references public.contracts(id), created_at timestamptz default now());
      create table public.finance_records(id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid(), record_type text, contract_id uuid references public.contracts(id), branch_id uuid, technician_id uuid, recipient_type text, amount numeric(14,2), record_date date, created_at timestamptz default now());
      insert into auth.users values('${user}'); insert into public.transportation_companies values('${company}','${user}');
      grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
      grant select,insert,update,delete on all tables in schema public to authenticated;
      alter table public.contracts enable row level security; create policy own on public.contracts for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
      alter table public.finance_records enable row level security; create policy own on public.finance_records for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
      alter table public.transportation_companies enable row level security; create policy own on public.transportation_companies for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());`)
    const migration = await readFile('supabase/migrations/202609080001_company_payments_and_discounts.sql', 'utf8')
    await db.exec(migration)
    await db.exec(migration) // Safe to rerun during setup.
    await db.exec(await readFile('supabase/migrations/202609080003_manual_assigned_payments.sql','utf8'))
    await db.exec(`set role authenticated; select set_config('test.user','${user}',false);`)
    const add = async (id, initial = 0, extra = {}) => db.query(`insert into public.contracts(id,contract_data,branch_id,payment_responsibility,transportation_company_id,discount_amount,initial_payment,parent_contract_id) values($1,$2,$3,'company',$4,400,$5,$6)`, [id, JSON.stringify({ total_amount_number: '5400', ...extra }), branch, company, initial, extra.parent || null])
    await t.test('initial receipt is saved once and document amount stays unchanged', async () => {
      await add(first, 1000)
      const { rows } = await db.query('select amount, recipient_type, branch_id from public.finance_records')
      assert.deepEqual(rows.map(r => [Number(r.amount),r.recipient_type,r.branch_id]), [[1000,'company',null]])
      assert.equal((await db.query('select contract_data from public.contracts')).rows[0].contract_data.total_amount_number, '5400')
      await add(second)
    })
    const pay = (amount, id = request) => db.query('select public.record_company_payment($1,$2,$3,$4)', [company, amount, '2026-09-08', id])
    await t.test('one receipt allocates across contracts without double counting', async () => {
      await pay(6000)
      const rows = (await db.query('select contract_id,sum(amount) as paid from public.finance_records group by contract_id')).rows
      assert.equal(Number(rows.find(r => r.contract_id === first).paid),5000)
      assert.equal(Number(rows.find(r => r.contract_id === second).paid),2000)
    })
    await t.test('retry is idempotent and changed requests are rejected', async () => {
      await pay(6000)
      assert.equal(Number((await db.query('select sum(amount) as paid from public.finance_records')).rows[0].paid),7000)
      await assert.rejects(pay(5000), /request has changed/)
    })
    await t.test('overpayment rolls back every allocated row', async () => {
      await assert.rejects(pay(4000, '77777777-7777-4777-8777-777777777777'), /exceeds/)
      assert.equal(Number((await db.query('select sum(amount) as paid from public.finance_records')).rows[0].paid),7000)
    })
    await t.test('edit preserves receipts and retires previous accounting version', async () => {
      const replacement = '88888888-8888-4888-8888-888888888888'
      await add(replacement, 0, { history_action: 'edit', parent: second })
      assert.equal((await db.query('select finance_active from public.contracts where id=$1', [second])).rows[0].finance_active,false)
      assert.equal(Number((await db.query('select sum(amount) as paid from public.finance_records where contract_id=$1',[replacement])).rows[0].paid),2000)
      await pay(3000,'99999999-9999-4999-8999-999999999999')
      assert.equal(Number((await db.query('select sum(amount) as paid from public.finance_records')).rows[0].paid),10000)
    })
    await t.test('technician contracts require manual receipts and targeted correction preserves manual payments', async () => {
      const id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
      await db.query("insert into public.contracts(id,contract_number,technician_id,contract_data,initial_payment) values($1,'AP001098',$2,'{\"total_amount_number\":\"5400\"}',5400)", [id, branch])
      assert.equal((await db.query('select * from public.finance_records where contract_id=$1',[id])).rows.length,0)
      // Reproduce the old automatic receipt and an independent manual receipt.
      await db.query("insert into public.finance_records(contract_id,technician_id,record_type,recipient_type,amount,created_at) select id,technician_id,'collection','technician',initial_payment,created_at from public.contracts where id=$1",[id])
      await db.query("insert into public.finance_records(contract_id,technician_id,record_type,recipient_type,amount) values($1,$2,'collection','technician',100)",[id,branch])
      await db.exec('reset role')
      await db.exec(await readFile('supabase/migrations/202609080004_correct_ap001098_receipt.sql','utf8'))
      await db.exec('set role authenticated')
      assert.equal(Number((await db.query('select sum(amount) as paid from public.finance_records where contract_id=$1',[id])).rows[0].paid),100)
      assert.equal((await db.query('select * from public.finance_receipt_corrections')).rows.length,1)
    })
    await t.test('company payment targets only the selected contract and validates its balance', async () => {
      await db.exec('reset role')
      await db.exec(await readFile('supabase/migrations/202609080005_company_contract_payment.sql','utf8'))
      await db.exec('set role authenticated')
      const chosen = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', other = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', paymentId = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
      await add(chosen); await add(other)
      const selectedPay = (contractId, amount, id = paymentId) => db.query('select public.record_company_payment($1,$2,$3,$4,$5)',[company,contractId,amount,'2026-09-08',id])
      await selectedPay(chosen,1000)
      await selectedPay(chosen,1000)
      assert.equal(Number((await db.query('select sum(amount) as paid from public.finance_records where contract_id=$1',[chosen])).rows[0].paid),1000)
      assert.equal((await db.query('select * from public.finance_records where contract_id=$1',[other])).rows.length,0)
      await assert.rejects(selectedPay(other,1000), /request has changed/)
      await assert.rejects(selectedPay(chosen,4500,'abababab-abab-4bab-8bab-abababababab'), /selected contract remaining balance/)
      await assert.rejects(selectedPay('cccccccc-cccc-4ccc-8ccc-cccccccccccc',100,'acacacac-acac-4cac-8cac-acacacacacac'), /active contract assigned/)
    })
    await t.test('another user cannot record a company payment', async () => {
      await db.exec("select set_config('test.user','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false)")
      await assert.rejects(db.query('select public.record_company_payment($1,$2,$3,$4,$5)',[company,first,1,'2026-09-08','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb']), /Company not found/)
    })
  } finally { await db.close() }
})
