import test from 'node:test';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';import {readFileSync,readdirSync} from 'node:fs';
test('technician returns release allocations once, keep history, and protect installed/other-user stock',async()=>{
const db=new PGlite(),owner=crypto.randomUUID(),other=crypto.randomUUID(),tech=crypto.randomUUID(),branch=crypto.randomUUID();
try{
await db.exec(`create role authenticated;create role anon;create role service_role;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.actor',true),'')::uuid$$;grant usage on schema auth to authenticated;`);
for(const f of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(readFileSync('supabase/migrations/'+f,'utf8').replace(/create extension if not exists pgcrypto;/gi,''));
await db.exec(`insert into auth.users values('${owner}'),('${other}');set test.actor='${owner}';
insert into branches(id,branch_name,branch_location,agent_name,agent_phone_number,install_one_year_amount,install_six_month_amount,update_one_year_amount,update_six_month_amount) values('${branch}','Test','Kabul','Test','123',0,0,0,0);
insert into technicians(id,full_name,father_name,phone_number,assigned_location,nid,branch_id) values('${tech}','Test','Test','123','Kabul','123','${branch}');
insert into inventory_stock(kind,device_model,device_brand,device_imei,quantity) values('device','M','B','001',1);
insert into inventory_stock(kind,sim_provider_name,sim_number,quantity) values('sim','P','099',3);`);
const device=(await db.query(`insert into technician_device_assignments(technician_id,device_model,device_imei,quantity) values($1,'M','001',1) returning id`,[tech])).rows[0].id;
const sim=(await db.query(`insert into technician_sim_assignments(technician_id,sim_provider_name,sim_number,quantity) values($1,'P','099',3) returning id`,[tech])).rows[0].id;
const call=(id,kind,n,req=crypto.randomUUID())=>db.query("select return_technician_stock($1,$2,$3,$4,current_date,'Test return')",[req,id,kind,n]);
await db.exec(`set role authenticated;set test.actor='${other}'`);await assert.rejects(call(device,'device',1),/RETURN_INVALID/);
await db.exec(`set test.actor='${owner}'`);await assert.rejects(call(device,'device',2),/RETURN_INVALID/);
const req=crypto.randomUUID();await call(device,'device',1,req);await call(device,'device',1,req);
await assert.rejects(call(device,'device',2,req),/RETURN_INVALID/);
await assert.rejects(call(device,'device',1),/RETURN_INVALID/);
assert.equal((await db.query('select * from technician_stock_returns')).rows.length,1);
await assert.rejects(db.exec('delete from technician_stock_returns'),/permission denied/);
await call(sim,'sim',1);await db.exec('reset role');
assert.equal((await db.query('select quantity from technician_sim_assignments where id=$1',[sim])).rows[0].quantity,2);
assert.equal((await db.query('select * from technician_device_assignments')).rows.length,0);
assert.equal((await db.query("select quantity from inventory_stock where kind='device'")).rows[0].quantity,1);
await db.exec('set role authenticated');await call(sim,'sim',2);
await assert.rejects(call(sim,'sim',1),/RETURN_INVALID/);
await db.exec('reset role');
assert.equal((await db.query('select * from technician_sim_assignments where id=$1',[sim])).rows.length,0);
await db.exec('reset role');
await db.query(`insert into technician_sim_assignments(id,technician_id,sim_provider_name,sim_number,quantity) values($1,$2,'P','099',2)`,[sim,tech]);
// Released stock can be assigned again; it was not added as a duplicate receipt.
const again=(await db.query(`insert into technician_device_assignments(technician_id,device_model,device_imei,quantity) values($1,'M','001',1) returning id`,[tech])).rows[0].id;
await db.query(`insert into contracts(starts_on,expires_on,technician_id,contract_data) values(current_date,current_date+180,$1,'{"imei":"001","sim_number":"099","total_amount_number":"0"}')`,[tech]);
await db.exec('set role authenticated');await assert.rejects(call(again,'device',1),/INSTALLATION_ASSIGNMENT_IN_USE/);await assert.rejects(call(sim,'sim',1),/INSTALLATION_ASSIGNMENT_IN_USE/);
await db.exec(`set test.actor='${other}'`);assert.equal((await db.query('select * from technician_stock_returns')).rows.length,0);
await db.exec(`set test.actor=''`);await assert.rejects(call(sim,'sim',1),/AUTH_REQUIRED/);
}finally{await db.close()}});
