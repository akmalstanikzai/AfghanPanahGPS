import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const db=new PGlite();try{
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('11111111-1111-1111-1111-111111111111');create table contracts(id uuid primary key default gen_random_uuid(),owner_id uuid default '11111111-1111-1111-1111-111111111111',contract_number text,parent_contract_id uuid references contracts(id));create table finance_records(id uuid default gen_random_uuid(),contract_id uuid references contracts(id),amount numeric);create table company_payment_requests(id uuid default gen_random_uuid(),contract_id uuid references contracts(id));insert into contracts(contract_number) values('AP001091'),('AP001089'),('KEEP');insert into finance_records(contract_id,amount) select id,5400 from contracts;`)
await db.exec(await readFile('C:/Users/Administrator/.codex/visualizations/2026/09/08/01a07f86-ec88-7bd1-b191-879e273efad5/delete-AP001091-AP001089.sql','utf8'))
assert.deepEqual((await db.query('select contract_number from contracts')).rows,[{contract_number:'KEEP'}]);assert.equal((await db.query('select count(*)::int as n from finance_records')).rows[0].n,1);assert.equal((await db.query('select count(*)::int as n from contract_deletion_archive')).rows[0].n,2);console.log('Targeted deletion verified: only the two selected contracts and their receipts removed, audit copies kept.')
}finally{await db.close()}
