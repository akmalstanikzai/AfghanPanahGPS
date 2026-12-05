import test from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import {assignmentBalances} from '../src/lib/installationStock.js'
test('holder stock decreases once per installation, not renewal or inactive version',()=>{const assignment={kind:'device',ownerType:'technician',technician_id:'t',device_imei:'001',quantity:1};const c={id:'c',technician_id:'t',contract_data:{imei:'001',sim_number:'099'}};const [r]=assignmentBalances([assignment],[c,{...c,id:'renew',contract_operation:'update'},{...c,id:'old',finance_active:false}]);assert.equal(r.installed,1);assert.equal(r.available,0)})
test('installation stock enforcement and renewals in PostgreSQL',async()=>{const db=new PGlite();try{
 await db.exec(`create table contracts(id uuid primary key default gen_random_uuid(), owner_id uuid, branch_id uuid,technician_id uuid,finance_active boolean default true,contract_operation text,contract_data jsonb);create table inventory_stock(id uuid default gen_random_uuid(),owner_id uuid,kind text,device_imei text,sim_number text,quantity int);create table sales(id uuid default gen_random_uuid(),owner_id uuid,device_imei text,quantity int);`)
 for(const owner of ['branch','technician'])for(const kind of ['device','sim'])await db.exec(`create table ${owner}_${kind}_assignments(id uuid default gen_random_uuid(),owner_id uuid,${owner}_id uuid,${kind==='device'?'device_imei':'sim_number'} text,quantity int)`)
 const migration=await readFile('supabase/migrations/202609120001_installation_stock.sql','utf8');await db.exec(migration);await db.exec(migration)
 const account='11111111-1111-1111-1111-111111111111',tech='22222222-2222-2222-2222-222222222222';const contract=`insert into contracts(owner_id,technician_id,contract_data) values('${account}','${tech}','{"imei":"001","sim_number":"099"}') returning id`;
 await assert.rejects(db.query(contract),/INSTALLATION_STOCK_MISSING/)
 await db.exec(`insert into inventory_stock(owner_id,kind,device_imei,sim_number,quantity) values('${account}','device','001',null,1),('${account}','sim',null,'099',1)`)
 await assert.rejects(db.query(contract),/INSTALLATION_STOCK_UNAVAILABLE/)
 await db.exec(`insert into technician_device_assignments(owner_id,technician_id,device_imei,quantity) values('${account}','${tech}','001',1);insert into technician_sim_assignments(owner_id,technician_id,sim_number,quantity) values('${account}','${tech}','099',1)`)
 const saved=(await db.query(contract)).rows[0];await assert.rejects(db.query(contract),/INSTALLATION_STOCK_UNAVAILABLE/)
 await db.exec(`update contracts set contract_data=contract_data||'{"owner_name":"Correct spelling"}' where id='${saved.id}'`)
 await db.exec(`insert into contracts(owner_id,technician_id,contract_operation,contract_data) values('${account}','${tech}','update','{"imei":"001","sim_number":"099"}')`)
 await assert.rejects(db.exec('delete from technician_device_assignments'),/INSTALLATION_ASSIGNMENT_IN_USE/)
 await assert.rejects(db.exec(`insert into branch_device_assignments(owner_id,branch_id,device_imei,quantity) values('${account}','${tech}','001',1)`),/ASSIGNMENT_STOCK_UNAVAILABLE/)
 await db.exec(`delete from contracts where id='${saved.id}'`);await db.query(contract)
 }finally{await db.close()}})
