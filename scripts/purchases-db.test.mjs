import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
test('migration preserves old purchases and generates unique IDs and device totals',async()=>{
 const db=new PGlite()
 try {
 await db.exec(`create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select '11111111-1111-4111-8111-111111111111'::uuid$$;create function public.set_updated_at() returns trigger language plpgsql as $$begin return new;end$$;insert into auth.users values(auth.uid());`)
 await db.exec(await readFile('supabase/migrations/202609050003_add_vendors_and_purchases.sql','utf8'))
 await db.exec(`insert into vendors(id,vendor_name,phone_number,address) values('22222222-2222-4222-8222-222222222222','Example','123','Here');insert into vendor_purchases(vendor_id,product_name,quantity,unit_price) select id,'Legacy',2,50 from vendors;`)
 await db.exec(await readFile('supabase/migrations/202609080008_purchases.sql','utf8'))
 await db.exec(`insert into vendor_purchases(vendor_id,product_name,purchase_type,device_model,device_brand,device_imei,payment_method,quantity,unit_price,other_expenses_per_device) select id,'Device','device','M','B','00123','bank',3,100,20 from vendors;insert into vendor_purchases(product_name,quantity,unit_price) values('Desk',1,80);`)
 const {rows}=await db.query('select purchase_code,total_price from vendor_purchases order by purchase_code')
 assert.equal(rows.length,3);assert.equal(new Set(rows.map(r=>r.purchase_code)).size,3);assert.deepEqual(rows.map(r=>Number(r.total_price)),[100,360,80])
 await assert.rejects(db.exec(`insert into vendor_purchases(product_name,purchase_type,quantity,unit_price) values('Bad','device',1,100)`),/purchase_details_required/)
 }finally{await db.close()}
})
