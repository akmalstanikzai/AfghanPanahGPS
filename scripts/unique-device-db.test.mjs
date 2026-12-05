import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
test('correction archives originals, deduplicates IMEIs, and enforces serialized devices',async()=>{const db=new PGlite();try{
 await db.exec(`create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select '11111111-1111-4111-8111-111111111111'::uuid$$;insert into auth.users values(auth.uid());create table sales(id uuid,quantity integer);create table branch_device_assignments(id uuid,quantity integer);create table technician_device_assignments(id uuid,quantity integer);`)
 await db.exec(await readFile('supabase/migrations/202609090001_inventory.sql','utf8'))
 await db.exec(`insert into inventory_stock(kind,device_model,device_brand,device_imei,quantity) values('device','FMC920','Teltonika','867655434687657',14),('device','FMC920','Teltonika',' 867655434687657 ',1);insert into sales values(gen_random_uuid(),2);`)
 await db.exec(await readFile('supabase/migrations/202609090004_unique_device_stock.sql','utf8'))
 const rows=(await db.query('select * from inventory_stock')).rows;assert.equal(rows.length,1);assert.equal(rows[0].quantity,1);assert.equal((await db.query('select * from inventory_device_corrections')).rows.length,2);assert.equal((await db.query('select * from sales')).rows[0].quantity,2)
 await assert.rejects(db.exec(`insert into inventory_stock(kind,device_model,device_brand,device_imei,quantity) values('device','M','B','NEW',14)`),/inventory_device_quantity_one/)
 await assert.rejects(db.exec(`insert into inventory_stock(kind,device_model,device_brand,device_imei,quantity) values('device','M','B',' 867655434687657 ',1)`),/inventory_device_imei_unique/)
 for(const table of ['sales','branch_device_assignments','technician_device_assignments'])await assert.rejects(db.exec(`insert into ${table} values(gen_random_uuid(),14)`),/Quantity must be 1/)
 }finally{await db.close()}})
