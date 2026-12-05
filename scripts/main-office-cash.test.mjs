import test from 'node:test';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';import {readFileSync} from 'node:fs';
test('existing company balance becomes cash once without deleting or double-counting records',async()=>{
const db=new PGlite(),owner='11111111-1111-4111-8111-111111111111';try{
await db.exec(`create schema auth;create role authenticated;create role anon;create table auth.users(id uuid primary key);insert into auth.users values('${owner}');create function auth.uid() returns uuid language sql as $$select '${owner}'::uuid$$;
create table money_accounts(id uuid primary key default gen_random_uuid(),owner_id uuid,account_type text,account_name text,currency text,opening_balance numeric,status text,description text,responsible_employee_id uuid,check(account_type<>'cash' or responsible_employee_id is not null));
create table finance_records(owner_id uuid,record_type text,amount numeric,account_id uuid);
create table expenses(owner_id uuid,amount numeric);create table vendor_purchases(owner_id uuid,total_price numeric);create table money_transfers(owner_id uuid,from_account_id uuid,to_account_id uuid,amount numeric);
create view money_account_balances as select a.*,a.opening_balance as balance from money_accounts a;
insert into finance_records values('${owner}','income',7600,null),('${owner}','salary',0,null);
insert into expenses values('${owner}',60);insert into vendor_purchases values('${owner}',0);`);
await db.exec(`insert into money_accounts(owner_id,account_type,account_name,currency,opening_balance,status) values('${owner}','bank','Existing bank','AFN',100,'active')`);
const sql=readFileSync('scripts/fixtures/main-office-cash-7540.sql','utf8');await db.exec(sql);await db.exec(sql);
let rows=(await db.query("select * from money_account_balances where account_type='cash'")).rows;assert.equal(rows.length,1);assert.equal(rows[0].account_type,'cash');assert.equal(Number(rows[0].balance),7540);
assert.equal((await db.query('select * from finance_records')).rows.length,2);
await db.query("insert into finance_records values($1,'income',200,$2)",[owner,rows[0].id]);await db.exec(sql);assert.equal(Number((await db.query("select balance from money_account_balances where account_type='cash'")).rows[0].balance),7740);
assert.equal((await db.query('select * from money_cash_carryforward')).rows.length,1);
}finally{await db.close()}});
