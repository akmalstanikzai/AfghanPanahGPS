import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
test('sales numbers, totals, stock enforcement and account isolation',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select '11111111-1111-4111-8111-111111111111'::uuid$$;insert into auth.users values(auth.uid()),('22222222-2222-4222-8222-222222222222');create table branch_device_assignments(id uuid default gen_random_uuid(),owner_id uuid default auth.uid(),device_imei text,quantity integer);create table technician_device_assignments(like branch_device_assignments including defaults);`)
 await db.exec(await readFile('supabase/migrations/202609090001_inventory.sql','utf8'))
 await db.exec(await readFile('supabase/migrations/202609090002_sales.sql','utf8'))
 await db.exec(`insert into inventory_stock(kind,device_model,device_brand,device_imei,quantity) values('device','M','B','00123',5),('sim',null,null,null,1)` .replace(",('sim',null,null,null,1)",''))
 await db.exec(`insert into branch_device_assignments(device_imei,quantity) values('00123',1)`)
 const insert=(quantity,imei='00123')=>db.exec(`insert into sales(customer_name,phone_number,device_imei,quantity,unit_price,issuer_name,issuer_phone,issuer_address) values('Buyer','123','${imei}',${quantity},125.50,'Company','456','Office')`)
 await insert(2);await insert(1)
 const {rows}=await db.query('select * from sales order by invoice_number');assert.equal(rows.length,2);assert.notEqual(rows[0].invoice_number,rows[1].invoice_number);assert.equal(Number(rows[0].subtotal),251);assert.equal(rows[0].product_name,'B M')
 await assert.rejects(insert(2),/INSUFFICIENT_DEVICE_STOCK/)
 await assert.rejects(insert(1,'missing'),/INSUFFICIENT_DEVICE_STOCK/)
 await assert.rejects(db.exec(`insert into technician_device_assignments(device_imei,quantity) values('00123',2)`),/INSUFFICIENT_DEVICE_STOCK/)
 await db.exec(`grant usage on schema public,auth to authenticated;grant select,insert,update,delete on sales to authenticated;grant select on inventory_stock,branch_device_assignments,technician_device_assignments to authenticated;set role authenticated;`)
 assert.equal((await db.query('select * from sales')).rows.length,2)
 await db.exec(`update sales set quantity=99;delete from sales;`)
 assert.equal((await db.query('select * from sales')).rows.length,2)
 await assert.rejects(db.exec(`insert into sales(owner_id,customer_name,phone_number,device_imei,quantity,unit_price,issuer_name,issuer_phone,issuer_address) values('22222222-2222-4222-8222-222222222222','Buyer','1','00123',1,1,'C','2','A')`))
 }finally{await db.close()}
})
