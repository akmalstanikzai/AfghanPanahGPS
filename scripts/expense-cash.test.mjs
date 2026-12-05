import test from 'node:test';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';import {readFileSync} from 'node:fs';
test('expenses use selected cash; historical snapshot costs are not deducted twice',async()=>{
const db=new PGlite(),owner='11111111-1111-4111-8111-111111111111';try{
await db.exec(`create schema auth;create role authenticated;create role anon;create table auth.users(id uuid primary key);insert into auth.users values('${owner}');create function auth.uid() returns uuid language sql as $$select '${owner}'::uuid$$;
create table money_accounts(id uuid primary key default gen_random_uuid(),owner_id uuid,account_type text,account_name text,currency text,opening_balance numeric,status text,description text,responsible_employee_id uuid,check(account_type<>'cash' or responsible_employee_id is not null));
create table finance_records(owner_id uuid,record_type text,amount numeric,account_id uuid);
create table expenses(owner_id uuid,amount numeric);create table vendor_purchases(owner_id uuid,total_price numeric);create table money_transfers(owner_id uuid,from_account_id uuid,to_account_id uuid,amount numeric);
create view money_account_balances as select a.*,a.opening_balance as balance from money_accounts a;
insert into finance_records values('${owner}','income',5000,null),('${owner}','salary',700,null);
insert into expenses values('${owner}',300);insert into vendor_purchases values('${owner}',1000);`);
const sql=readFileSync('supabase/migrations/202609130003_carry_forward_existing_cash.sql','utf8');await db.exec(sql);await db.exec(sql);
let rows=(await db.query('select * from money_account_balances')).rows;assert.equal(rows.length,1);assert.equal(rows[0].account_type,'cash');assert.equal(Number(rows[0].balance),3000);
assert.equal((await db.query('select * from finance_records')).rows.length,2);
await db.query("insert into finance_records values($1,'income',200,$2)",[owner,rows[0].id]);await db.exec(sql);assert.equal(Number((await db.query('select balance from money_account_balances')).rows[0].balance),3200);
assert.equal((await db.query('select * from money_cash_carryforward')).rows.length,1);

await db.exec(`insert into expenses values('${owner}',40)`);
const expenseMigration=readFileSync('supabase/migrations/202609140001_expense_cash_accounts.sql','utf8');await db.exec(expenseMigration);
assert.equal(Number((await db.query('select balance from money_account_balances')).rows[0].balance),3160);
await db.query('insert into expenses(owner_id,amount,account_id) values($1,50,$2)',[owner,rows[0].id]);
assert.equal(Number((await db.query('select balance from money_account_balances')).rows[0].balance),3110);
await assert.rejects(db.query('insert into expenses(owner_id,amount,account_id) values($1,9999,$2)',[owner,rows[0].id]),/INSUFFICIENT_ACCOUNT_BALANCE/);
await assert.rejects(db.query('insert into expenses(owner_id,amount) values($1,10)',[owner]),/ACCOUNT_REQUIRED/);
// Edits only adjust the difference; moving cash accounts restores the old account.
await db.query('update expenses set amount=80 where amount=50');assert.equal(Number((await db.query('select balance from money_account_balances')).rows[0].balance),3080);
await db.query('update expenses set amount=25.5 where amount=80');assert.equal(Number((await db.query('select balance from money_account_balances')).rows[0].balance),3134.5);
await assert.rejects(db.query('update expenses set amount=99999 where amount=25.5'),/INSUFFICIENT_ACCOUNT_BALANCE/);
const second=(await db.query(`insert into money_accounts(owner_id,account_type,account_name,currency,opening_balance,status) values($1,'cash','Second','AFN',100,'active') returning id`,[owner])).rows[0].id;
await db.query('update expenses set account_id=$1 where amount=25.5',[second]);
assert.equal(Number((await db.query('select balance from money_account_balances where id=$1',[rows[0].id])).rows[0].balance),3160);
assert.equal(Number((await db.query('select balance from money_account_balances where id=$1',[second])).rows[0].balance),74.5);
await db.query('delete from expenses where amount=25.5');assert.equal(Number((await db.query('select balance from money_account_balances where id=$1',[rows[0].id])).rows[0].balance),3160);
}finally{await db.close()}});
