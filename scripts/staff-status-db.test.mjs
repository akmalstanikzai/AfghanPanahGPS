import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
test('database blocks inactive/suspended employees and permits reactivation',async()=>{
 const db=new PGlite()
 try {
 await db.exec("create table technicians(id uuid primary key, owner_id uuid, nid text, status text check(status in ('active','inactive')));create table employees(id uuid primary key,owner_id uuid,nid text,employment_status text);create table contracts(id serial primary key,owner_id uuid,technician_id uuid);")
 await db.exec(await readFile('supabase/migrations/202609080006_staff_status.sql','utf8'))
 await db.exec("insert into technicians values('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','001','active');insert into employees values('33333333-3333-4333-8333-333333333333','22222222-2222-4222-8222-222222222222','۰۰۱','inactive')")
 const add=()=>db.exec("insert into contracts(owner_id,technician_id) values('22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111')")
 await assert.rejects(add(),/Only active staff/)
 await db.exec("update employees set employment_status='suspended'")
 await assert.rejects(add(),/Only active staff/)
 await db.exec("update employees set employment_status='active'")
 await add()
 await db.exec("update technicians set status='suspended'")
 await assert.rejects(add(),/Only active staff/)
 assert.equal((await db.query('select * from contracts')).rows.length,1)
 } finally {await db.close()}
})
