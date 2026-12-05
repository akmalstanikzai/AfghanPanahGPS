import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { financeBalances } from '../src/features/finance/financeLedger.js'
import { paymentSummary } from '../src/lib/contractFinance.js'

test('public QR balances match the existing ledger for receipts, dated group credits, branch fees and company payments',async()=>{
 const db=new PGlite(),owner=crypto.randomUUID(),other=crypto.randomUUID(),tech=crypto.randomUUID(),branch=crypto.randomUUID()
 try {
 await db.exec(`create role authenticated;create role anon;create schema qr_private;grant usage on schema qr_private to anon,authenticated;
 create table public.branches(id uuid primary key,owner_id uuid,install_one_year_amount numeric,install_six_month_amount numeric,update_one_year_amount numeric,update_six_month_amount numeric,install_one_year_percentage numeric,install_six_month_percentage numeric,update_one_year_percentage numeric,update_six_month_percentage numeric);
 create table public.contracts(id uuid primary key,owner_id uuid,qr_code_id uuid,contract_number text,starts_on date,expires_on date,status text default 'active',finance_active boolean default true,payment_responsibility text default 'assigned',discount_amount numeric default 0,branch_id uuid,technician_id uuid,contract_operation text,contract_term_months integer,created_at timestamptz,contract_data jsonb);
 create table public.inventory_stock(id uuid primary key,owner_id uuid,kind text,device_imei text,device_model text);
 create table public.qr_codes(id uuid primary key,owner_id uuid,number text);
 create table public.finance_records(id uuid primary key,owner_id uuid,record_type text,contract_id uuid,branch_id uuid,technician_id uuid,recipient_type text,amount numeric,created_at timestamptz);
 insert into branches values('${branch}','${owner}',1000,500,300,200,0,0,0,0);`)
 await db.exec(readFileSync('supabase/migrations/20261205150136_qr_reference_details.sql','utf8'))
 const ids=[]
 async function contract(total,created,values={}){
  const id=crypto.randomUUID();ids.push(id)
  const data={total_amount_number:total,contract_type:'new',service_months:12,imei:'IMEI-TEST',device_type:'Model-TEST',sim_number:'0700000000',provider_address:'Office',owner_name:'Sample'}
  await db.query("insert into contracts(id,owner_id,contract_number,starts_on,expires_on,created_at,technician_id,branch_id,payment_responsibility,discount_amount,contract_data) values($1,$2,$3,'2026-01-01','2027-01-01',$4,$5,$6,$7,$8,$9)",[id,owner,'AP'+ids.length,created,tech,values.branch_id||null,values.payment_responsibility||'assigned',values.discount_amount||0,JSON.stringify({...data,...values.data})]);return id
 }
 const first=await contract('1000','2026-01-01'),second=await contract('2000','2026-02-01'),future=await contract('500','2026-03-01')
 const branchFirst=await contract('5400','2026-01-01',{branch_id:branch}),branchSecond=await contract('3000','2026-02-01',{branch_id:branch,data:{service_months:6}})
 const company=await contract('1500','2026-01-01',{payment_responsibility:'company',discount_amount:100})
 const missing=await contract('','2026-01-01')
 async function receipt(amount,created,contractId=null,branchId=null,companyPayment=false,actor=owner){
  await db.query("insert into finance_records values($1,$2,'collection',$3,$4,$5,$6,$7,$8)",[crypto.randomUUID(),actor,contractId,branchId,branchId?null:tech,companyPayment?'company':branchId?'branch':'technician',amount,created])
 }
 async function verify(){
  const contracts=(await db.query('select * from contracts where owner_id=$1',[owner])).rows.map(row=>({...row,created_at:row.created_at.toISOString()}))
  const receipts=(await db.query('select * from finance_records where owner_id=$1 order by id',[owner])).rows.map(row=>({...row,created_at:row.created_at.toISOString()}))
  const branches=(await db.query('select * from branches')).rows
  const ledger=new Map(financeBalances(contracts,receipts,branches,[]).flatMap(group=>group.contracts.map(row=>[row.contract.id,row.remaining])))
  for(const c of contracts){
   const actual=(await db.query('select qr_private.contract_remaining(c) as balance from contracts c where id=$1',[c.id])).rows[0].balance
   if(c.id===missing){assert.equal(actual,null);continue}
   const expected=c.payment_responsibility==='company'?paymentSummary(c,receipts).remaining:ledger.get(c.id)??0
   assert.equal(Number(actual),expected,c.contract_number)
  }
 }
 await verify()
 await receipt(1800,'2026-02-15');await receipt(200,'2026-02-20',first)
 await receipt(2000,'2026-02-20',branchFirst,branch);await receipt(400,'2026-02-20',company,null,true)
 await receipt(999999,'2026-02-20',first,null,false,other)
 await verify()
 assert.equal(Number((await db.query('select qr_private.contract_remaining(c) as balance from contracts c where id=$1',[future])).rows[0].balance),500,'earlier credits must not pay later contracts')
 await receipt(2500,'2026-04-01',second);await verify()
 await db.query("update branches set install_one_year_amount=null,install_one_year_percentage=12.5 where id=$1",[branch]);await verify()
 await db.query("update contracts set contract_operation='update' where id=$1",[branchSecond]);await verify()
 await db.query("update contracts set expires_on='2026-07-01',contract_data=contract_data||'{\"service_months\":\"12.0\"}' where id=$1",[branchSecond]);await verify()
 const qr=crypto.randomUUID();await db.query("insert into qr_codes values($1,$2,'12345678')",[qr,owner]);await db.query('update contracts set qr_code_id=$1 where id=$2',[qr,first])
 await db.query("insert into inventory_stock values($1,$2,'device','IMEI-TEST','Inventory Model')",[crypto.randomUUID(),owner]);
 await db.query("update contracts set contract_data=contract_data-'device_type' where id=$1",[first]);
 await db.exec('set role anon')
 const data=(await db.query("select public.lookup_qr_contract('12345678') as data")).rows[0].data
 assert.equal(data.remaining_balance,0);assert.equal(data.device.imei,'IMEI-TEST');assert.equal(data.device.model,'Inventory Model');assert.equal(data.provider_address,'Office')
 assert.equal((await db.query("select has_function_privilege('anon','qr_private.contract_remaining(public.contracts)','EXECUTE') as allowed")).rows[0].allowed,false)
 await assert.rejects(db.exec('select * from finance_records'),/permission denied/)
 await assert.rejects(db.exec('select qr_private.contract_remaining(c) from contracts c'),/permission denied/)
 assert.equal((await db.query("select public.lookup_qr_contract('99999999') as data")).rows[0].data,null)
 }finally{await db.close()}
})
