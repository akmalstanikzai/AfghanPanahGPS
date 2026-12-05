import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {holderStock} from '../src/lib/installationStock.js';
import {financeBalances} from '../src/features/finance/financeLedger.js';
const db=new PGlite();const account='11111111-1111-1111-1111-111111111111',tech='22222222-2222-2222-2222-222222222222',branch='33333333-3333-3333-3333-333333333333';
try{
await db.exec(`create table branches(id uuid primary key);insert into branches values('${branch}');create table technicians(id uuid primary key,owner_id uuid,branch_id uuid);insert into technicians values('${tech}','${account}','${branch}');
create table contracts(id uuid primary key default gen_random_uuid(),owner_id uuid,branch_id uuid,technician_id uuid,finance_active boolean default true,contract_operation text,contract_data jsonb,payment_responsibility text default 'assigned');
create table finance_records(owner_id uuid,branch_id uuid,technician_id uuid,contract_id uuid,record_type text,recipient_type text,amount numeric);
create table inventory_stock(id uuid default gen_random_uuid(),owner_id uuid,kind text,device_imei text,sim_number text,quantity int);
create table sales(id uuid default gen_random_uuid(),owner_id uuid,device_imei text,quantity int);`);
for(const owner of ['branch','technician'])for(const kind of ['device','sim'])await db.exec(`create table ${owner}_${kind}_assignments(id uuid default gen_random_uuid(),owner_id uuid,${owner}_id uuid,${kind==='device'?'device_imei':'sim_number'} text,quantity int)`);
await db.exec(readFileSync('supabase/migrations/202609120001_installation_stock.sql','utf8'));
await db.exec(`insert into inventory_stock(owner_id,kind,device_imei,sim_number,quantity) values('${account}','device','001',null,1),('${account}','sim',null,'099',1);
insert into technician_device_assignments(owner_id,technician_id,device_imei,quantity) values('${account}','${tech}','001',1);`);
const sql=readFileSync('supabase/migrations/202609130001_branch_technician_responsibility.sql','utf8');await db.exec(sql);await db.exec(sql);
assert.equal((await db.query('select branch_id from technician_device_assignments')).rows[0].branch_id,branch);
await db.exec(`insert into technician_sim_assignments(owner_id,technician_id,sim_number,quantity) values('${account}','${tech}','099',1)`);
await db.exec(`insert into contracts(owner_id,technician_id,contract_data) values('${account}','${tech}','{"imei":"001","sim_number":"099","total_amount_number":"5400"}')`);
const contracts=(await db.query('select * from contracts')).rows;assert.equal(contracts[0].branch_id,branch);
const devices=(await db.query('select * from technician_device_assignments')).rows,sims=(await db.query('select * from technician_sim_assignments')).rows;
assert.deepEqual(holderStock(devices,sims,contracts,'branch',branch).device,{assigned:1,installed:1,available:0});
assert.equal(holderStock(devices,sims,contracts,'technician',tech).device.installed,1);
const balances=financeBalances(contracts,[],[{id:branch}], [{id:tech}]);assert.equal(balances.length,1);assert.equal(balances[0].ownerType,'branch');assert.equal(balances[0].total,5400);
await assert.rejects(db.exec(`insert into branch_device_assignments(owner_id,branch_id,device_imei,quantity) values('${account}','${branch}','001',1)`),/ASSIGNMENT_STOCK_UNAVAILABLE/);
console.log('PASS: existing and new technician stock belongs to branch; installation consumes exact items; branch owes money; stock counted once.');
}finally{await db.close()}
