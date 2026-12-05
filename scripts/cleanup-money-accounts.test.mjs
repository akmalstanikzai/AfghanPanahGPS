import test from 'node:test';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';import {readFileSync} from 'node:fs';
test('test-account cleanup preserves cash and blocks linked payments',async()=>{
const db=new PGlite();try{
await db.exec(`create table money_accounts(id int primary key,owner_id uuid,account_name text,account_type text,currency text,opening_balance numeric);
create table money_transfers(owner_id uuid,from_id int,to_id int,amount numeric);
create table finance_records(account_id int);create table contracts(payment_account_id int);create table company_payment_requests(account_id int);
create view money_account_balances as select a.*,opening_balance+coalesce((select sum(amount) from money_transfers where to_id=a.id),0)-coalesce((select sum(amount) from money_transfers where from_id=a.id),0) as balance from money_accounts a;
insert into money_accounts values(1,'11111111-1111-4111-8111-111111111111','Main office','cash','AFN',7540),(2,'11111111-1111-4111-8111-111111111111','Test bank','bank','AFN',0),(3,'11111111-1111-4111-8111-111111111111','Test Sarafi','sarafi','AFN',0);
insert into money_transfers values('11111111-1111-4111-8111-111111111111',1,2,500),('11111111-1111-4111-8111-111111111111',2,3,100);
insert into finance_records values(2);`);
const sql=readFileSync('scripts/fixtures/cleanup-test-money-accounts.sql','utf8');await assert.rejects(db.exec(sql),/linked business payments/);await db.exec('rollback');assert.equal((await db.query('select * from money_accounts')).rows.length,3);assert.equal((await db.query('select * from money_transfers')).rows.length,2);
await db.exec('delete from finance_records');await db.exec(sql);await db.exec(sql);const rows=(await db.query('select * from money_account_balances')).rows;assert.equal(rows.length,1);assert.equal(rows[0].account_name,'Main office');assert.equal(Number(rows[0].balance),7540);assert.equal((await db.query('select * from money_transfers')).rows.length,0);
}finally{await db.close()}});
