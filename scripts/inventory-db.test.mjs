import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
test('inventory validates device and SIM fields and isolates account records',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select '11111111-1111-4111-8111-111111111111'::uuid$$;insert into auth.users values(auth.uid()),('22222222-2222-4222-8222-222222222222');`)
 await db.exec(await readFile('supabase/migrations/202609090001_inventory.sql','utf8'))
 await db.exec(`insert into inventory_stock(kind,device_model,device_brand,device_imei,quantity) values('device','M','B','00123',3);insert into inventory_stock(owner_id,kind,sim_provider_name,sim_number,quantity) values('22222222-2222-4222-8222-222222222222','sim','Provider','00012',1);grant usage on schema public,auth to authenticated;grant select,insert on inventory_stock to authenticated;set role authenticated;`)
 assert.equal((await db.query('select * from inventory_stock')).rows.length,1)
 await assert.rejects(db.exec(`insert into inventory_stock(kind,quantity) values('device',1)`),/inventory_required_fields/)
 await assert.rejects(db.exec(`insert into inventory_stock(owner_id,kind,sim_provider_name,sim_number,quantity) values('22222222-2222-4222-8222-222222222222','sim','P','111',1)`),/row-level security/)
 }finally{await db.close()}
})
