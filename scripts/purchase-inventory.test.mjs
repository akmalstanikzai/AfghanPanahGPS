import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
const owner='11111111-1111-4111-8111-111111111111',vendor='22222222-2222-4222-8222-222222222222'
test('device and SIM purchases atomically add linked stock without duplicating historical entries',async()=>{const db=new PGlite();try{
 await db.exec(`create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select '${owner}'::uuid$$;create function public.set_updated_at() returns trigger language plpgsql as $$begin return new;end$$;insert into auth.users values(auth.uid());`)
 for(const file of ['202609050003_add_vendors_and_purchases.sql','202609080008_purchases.sql','202609090001_inventory.sql'])await db.exec(await readFile('supabase/migrations/'+file,'utf8'))
 await db.exec(`create unique index inventory_device_imei_unique on inventory_stock(owner_id,trim(device_imei)) where kind='device';insert into vendors(id,vendor_name,phone_number,address) values('${vendor}','Vendor','123','Office');insert into vendor_purchases(vendor_id,product_name,quantity,unit_price) values('${vendor}','Legacy item',2,50);`)
 const migration=await readFile('supabase/migrations/202609090006_purchase_inventory.sql','utf8');await db.exec(migration);await db.exec(migration)
 assert.equal((await db.query('select * from inventory_stock')).rows.length,0)
 const purchase=(imei,quantity=1)=>`insert into vendor_purchases(vendor_id,product_name,purchase_type,purchase_date,device_model,device_brand,device_imei,payment_method,quantity,unit_price,other_expenses_per_device) values('${vendor}','GPS','device','2026-09-03','FMC920','Teltonika','${imei}','cash',${quantity},100,20)`
 await db.exec(purchase('00123'))
 const stock=(await db.query('select * from inventory_stock')).rows[0];assert.equal(stock.quantity,1);assert.equal(stock.device_imei,'00123');assert.equal(stock.device_brand,'Teltonika');assert.ok(stock.purchase_id)
 assert.equal(Number((await db.query(`select total_price from vendor_purchases where id='${stock.purchase_id}'`)).rows[0].total_price),120)
 await assert.rejects(db.exec(purchase('00123')),/PURCHASE_DEVICE_EXISTS/)
 await assert.rejects(db.exec(purchase('different',14)),/PURCHASE_DEVICE_QUANTITY/)
 assert.equal((await db.query('select * from vendor_purchases')).rows.length,2)
 await db.exec(`insert into vendor_purchases(vendor_id,product_name,purchase_type,sim_provider_name,sim_number,quantity,unit_price) values('${vendor}','SIM','sim','Provider','000456',2,50)`)
 assert.equal((await db.query("select * from inventory_stock where kind='sim'")).rows[0].sim_provider_name,'Provider')
 await assert.rejects(db.exec(`insert into vendor_purchases(vendor_id,product_name,purchase_type,sim_number,quantity,unit_price) values('${vendor}','SIM','sim','000789',1,50)`),/PURCHASE_SIM_PROVIDER/)
 await assert.rejects(db.exec(`update inventory_stock set quantity=2 where purchase_id='${stock.purchase_id}'`),/PURCHASE_STOCK_LINKED/)
 await assert.rejects(db.exec(`update vendor_purchases set device_imei='CHANGED' where id='${stock.purchase_id}'`),/PURCHASE_STOCK_LINKED/)
 await assert.rejects(db.exec(`delete from vendor_purchases where id='${stock.purchase_id}'`),/foreign key constraint/)
 // One duplicate invalidates the whole multi-row import, including its stock rows.
 const batch=purchase('NEW').replace(/;$/,'').replace('values', 'values')+`;`+purchase('00123')
 await assert.rejects(db.exec('begin;'+batch+';commit;'),/PURCHASE_DEVICE_EXISTS/);await db.exec('rollback;')
 assert.equal((await db.query("select * from inventory_stock where device_imei='NEW'")).rows.length,0)
 }finally{await db.close()}})
