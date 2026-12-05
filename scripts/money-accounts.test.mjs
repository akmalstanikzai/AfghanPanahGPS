import test from 'node:test';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';import {readFileSync} from 'node:fs';
test('money account ledger, transfers, receipts, salary and tenant isolation',async()=>{
 const db=new PGlite(),user='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',company='33333333-3333-4333-8333-333333333333';
 try{
 await db.exec(`create schema auth;create role authenticated;create role anon;create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''test.user'',true),'''')::uuid';create table auth.users(id uuid primary key);
 create table branches(id uuid primary key,owner_id uuid);create table employees(id uuid primary key,owner_id uuid);insert into employees values('${user}','${user}');
 create table transportation_companies(id uuid primary key,owner_id uuid);insert into transportation_companies values('${company}','${user}');
 create table contracts(id uuid primary key default gen_random_uuid(),owner_id uuid default auth.uid(),contract_number text,contract_data jsonb default '{}',branch_id uuid,technician_id uuid,parent_contract_id uuid,created_at timestamptz default now());
 create table finance_records(id uuid primary key default gen_random_uuid(),owner_id uuid default auth.uid(),record_type text,contract_id uuid,branch_id uuid,technician_id uuid,recipient_type text,amount numeric(14,2),record_date date,created_at timestamptz default now());
 insert into auth.users values('${user}'),('${other}');grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 grant select,insert,update,delete on all tables in schema public to authenticated;
 alter table finance_records enable row level security;create policy own on finance_records for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());`);
 for(const file of ['202609080001_company_payments_and_discounts.sql','202609080003_manual_assigned_payments.sql','202609080005_company_contract_payment.sql','202609130002_money_accounts.sql','202610220001_company_batch_payments.sql'])await db.exec(readFileSync('supabase/migrations/'+file,'utf8'));
 await db.exec(`set role authenticated;select set_config('test.user','${user}',false)`);
 const cash=(await db.query(`insert into money_accounts(account_type,account_name,responsible_employee_id,opening_balance) values('cash','Cash',$1,1000) returning id`,[user])).rows[0].id;
 const bank=(await db.query(`insert into money_accounts(account_type,account_name,bank_name,holder_name,account_number) values('bank','Bank','Bank','Owner','001') returning id`)).rows[0].id;
 const bal=async id=>Number((await db.query('select balance from money_account_balances where id=$1',[id])).rows[0].balance);
 await db.query(`insert into finance_records(record_type,amount,account_id) values('income',500,$1),('salary',200,$1)`,[cash]);assert.equal(await bal(cash),1300);
 const request=crypto.randomUUID();const transfer=()=>db.query(`select transfer_money($1,$2,$3,300,current_date,null)`,[request,cash,bank]);await transfer();await transfer();assert.equal(await bal(cash),1000);assert.equal(await bal(bank),300);
 await assert.rejects(db.query(`select transfer_money($1,$2,$3,5000,current_date,null)`,[crypto.randomUUID(),cash,bank]),/INSUFFICIENT_ACCOUNT_BALANCE/);
 await assert.rejects(db.query(`insert into finance_records(record_type,amount,account_id) values('salary',2000,$1)`,[cash]),/INSUFFICIENT_ACCOUNT_BALANCE/);
 await assert.rejects(db.query(`insert into finance_records(record_type,amount) values('income',100)`),/ACCOUNT_REQUIRED/);
 const contract=(await db.query(`insert into contracts(contract_data,payment_responsibility,transportation_company_id,initial_payment,payment_account_id) values('{"total_amount_number":"5400"}','company',$1,100,$2) returning id`,[company,bank])).rows[0].id;assert.equal(await bal(bank),400);
 const req=crypto.randomUUID();for(let i=0;i<2;i++)await db.query('select record_company_payment($1,$2,50,current_date,$3,$4)',[company,contract,req,bank]);assert.equal(await bal(bank),450);
 const secondContract=(await db.query(`insert into contracts(contract_data,payment_responsibility,transportation_company_id,initial_payment,payment_account_id) values('{"total_amount_number":"5400"}','company',$1,0,$2) returning id`,[company,bank])).rows[0].id;
 const batch=crypto.randomUUID();for(let i=0;i<2;i++)await db.query('select record_company_payments($1,$2::uuid[],6000,current_date,$3,$4)',[company,[contract,secondContract],batch,bank]);
 assert.equal(await bal(bank),6450);assert.equal(Number((await db.query('select sum(amount) total from finance_records where contract_id=$1',[secondContract])).rows[0].total),750);
 await assert.rejects(db.query('select record_company_payments($1,$2::uuid[],6001,current_date,$3,$4)',[company,[contract,secondContract],batch,bank]),/request has changed/);
 await assert.rejects(db.query('select record_company_payments($1,$2::uuid[],99999,current_date,$3,$4)',[company,[contract,secondContract],crypto.randomUUID(),bank]),/selected contracts remaining balance/);assert.equal(await bal(bank),6450);
 await assert.rejects(db.query('select record_company_payments($1,$2::uuid[],10,current_date,$3,$4)',[company,[secondContract,secondContract],crypto.randomUUID(),bank]),/only once/);
 await db.query(`update money_accounts set status='inactive' where id=$1`,[bank]);await assert.rejects(db.query(`insert into finance_records(record_type,amount,account_id) values('income',10,$1)`,[bank]),/ACCOUNT_UNAVAILABLE/);

 const usd=(await db.query(`insert into money_accounts(account_type,account_name,sarafi_name,saraf_name,currency,opening_balance) values('sarafi','USD','Exchange','Person','USD',500) returning id`)).rows[0].id;
 await assert.rejects(db.query(`select transfer_money($1,$2,$3,10,current_date,null)`,[crypto.randomUUID(),cash,usd]),/TRANSFER_INVALID/);
 await assert.rejects(db.query(`insert into finance_records(record_type,amount,account_id) values('income',10,$1)`,[usd]),/ACCOUNT_CURRENCY/);
 await assert.rejects(db.query(`update money_accounts set opening_balance=9999 where id=$1`,[cash]),/cannot change/);
 const income=(await db.query(`insert into finance_records(record_type,amount,account_id) values('income',25,$1) returning id`,[cash])).rows[0].id;
 assert.equal(await bal(cash),1025);await db.query('delete from finance_records where id=$1',[income]);assert.equal(await bal(cash),1000);
 assert.equal(await bal(usd),500);
 await db.exec(`select set_config('test.user','${other}',false)`);assert.equal((await db.query('select * from money_account_balances')).rows.length,0);
 await assert.rejects(db.query(`insert into finance_records(record_type,amount,account_id) values('income',10,$1)`,[cash]),/ACCOUNT_UNAVAILABLE/);
 await assert.rejects(db.query(`select transfer_money($1,$2,$3,10,current_date,null)`,[crypto.randomUUID(),cash,bank]),/TRANSFER_INVALID/);
 }finally{await db.close()}
});
