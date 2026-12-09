import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { pathToFileURL } from 'node:url'
import { unlink } from 'node:fs/promises'
import path from 'node:path'
test('verification hides IMEI and GPS SIM while retaining model and contract details',async()=>{
 const output=path.resolve('tmp/verification-reference-test.mjs')
 await build({entryPoints:['src/features/qr/PublicScanPage.jsx'],outfile:output,bundle:true,format:'esm',platform:'node',packages:'external',jsx:'automatic',loader:{'.css':'empty','.png':'dataurl'},define:{'import.meta.env':'{}'}})
 try{
  const {VerificationView}=await import(pathToFileURL(output).href)
  const data={status:'active',contract_number:'AP-TEST',starts_on:'2026-01-01',expires_on:'2027-01-01',as_of:'2026-12-05',remaining_days:27,remaining_balance:0,provider_address:'Office Address',device:{imei:'IMEI-123',model:'FMC-TEST',sim_number:'SIM-123'},vehicle:{plate_number:'PLATE-123',plate_issue:'Kabul',type:'Truck',model:'2025',color:'White',capacity:'10',chassis_number:'CHASSIS-123'},company:{name:'Transport Name',owner:'Representative',phone:'Company Phone'},driver:{name:'Driver Name'},owner:{name:'Owner Name',phone:'Owner Phone'}}
  const render=data=>renderToStaticMarkup(React.createElement(VerificationView,{number:'12345678',language:'en',result:{data,loading:false,error:false}}))
  const html=render(data)
  for(const value of ['FMC-TEST','PLATE-123','CHASSIS-123','Representative','Company Phone','Driver Name','Owner Name','Owner Phone','Khurshid Plaza, Silo Road, opposite the Kabul Transport Directorate.','Settled','12'])assert.ok(html.includes(value),value)
  for(const value of ['IMEI-123','SIM-123','Device IMEI','GPS SIM number']) assert.ok(!html.includes(value),value)
  assert.ok(html.includes('role="progressbar"'))
  const sparse=render({...data,device:{},vehicle:{},provider_address:' ',remaining_balance:null,company:{},driver:{},owner:{name:'Owner Name',phone:' '}})
  for(const label of ['Device IMEI','Device model','GPS SIM number','Vehicle specifications','Company name','Remaining balance','Phone · Vehicle owner'])assert.ok(!sparse.includes(label),label)
  assert.ok(sparse.includes('Owner Name'))
  assert.ok(!sparse.includes('—'))
  const unpaid=render({...data,remaining_balance:1234.5})
  assert.ok(unpaid.includes('1234.5'));assert.ok(unpaid.includes('AFN'));assert.ok(!unpaid.includes('Settled'))
 }finally{await unlink(output)}
})
