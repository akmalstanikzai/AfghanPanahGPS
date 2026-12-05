import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import ExcelJS from 'exceljs'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {buildMinistryReport} from '../src/lib/ministry.js'
test('template workbook retains merges, styles, identifiers, totals and grows beyond 20 rows',async()=>{
 await mkdir('tmp',{recursive:true});const output=path.resolve('tmp/ministry-test.mjs')
 await build({entryPoints:['src/lib/ministryExcel.js'],outfile:output,bundle:true,platform:'node',format:'esm',packages:'external'})
 const {createMinistryWorkbook}=await import(pathToFileURL(output).href)
 for(const count of [0,1,10,20,23,100]){const rows=Array.from({length:count},(_,i)=>({starts_on:'2026-09-01',contract_number:'AP'+i,contract_operation:i%2?'update':'installation',contract_data:{vehicle_type:'Unknown',plate_number:'000123',sim_number:'000456'}}));const report=buildMinistryReport({start:'2026-09-01',end:'2026-09-30',ministryPeriod:'monthly',ministryRepresentative:'Representative',ministryPhone:'000789'},{contracts:rows});const wb=await createMinistryWorkbook(report,'fa',await readFile('public/ministry-logo.png'));const bytes=await wb.xlsx.writeBuffer();const reread=new ExcelJS.Workbook();await reread.xlsx.load(bytes);const sheet=reread.worksheets[0],extra=count?1:0,grand=31+(count-20)+extra;assert.equal(sheet.getCell('E'+grand).result,count);assert.equal(sheet.getCell('H'+(28+(count-20))).text,'000789');assert.equal(sheet.views[0].rightToLeft,true);assert.equal(sheet.pageSetup.fitToHeight,0);assert.equal(sheet.getImages().length,1);assert.ok(sheet.getCell('A1').isMerged);assert.equal(sheet.getCell('A4').fill.fgColor.argb,'FFFF4802');if(count)assert.equal(sheet.getCell('C6').value,'000123')}
})
test('print template includes new/renewal headers, summary and company logo',async()=>{
 const output=path.resolve('tmp/ministry-render.mjs');await build({entryPoints:['src/features/reporting/MinistryDocument.jsx'],outfile:output,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',define:{'import.meta.env.BASE_URL':'"file:///D:/Rayan%20Tech%20solution/GPS/public/"'}})
 const {default:Document,ministryCss}=await import(pathToFileURL(output).href)
 const contracts=Array.from({length:20},(_,i)=>({starts_on:'2026-09-01',contract_number:'AP'+i,contract_operation:i%3?'installation':'update',contract_data:{vehicle_type:'لاری',plate_number:'12345',plate_issue:'کابل',sim_number:'93700000123',company_name:'شرکت ترانسپورتی',install_address:'کابل',technician_name:'احمد',technician_phone:'93700000456'}}))
 const report=buildMinistryReport({start:'2026-08-29',end:'2026-09-03',ministryPeriod:'weekly',ministryRepresentative:'مسؤول شرکت',ministryPhone:'93700000789'},{contracts})
 for(const language of ['en','fa','ps']){const html=renderToStaticMarkup(React.createElement(Document,{report,language}));assert.ok(html.includes('rowspan="2"'));assert.ok(html.includes('ministry-logo.png'));assert.ok(html.includes('1405/06/07'));assert.ok(!html.includes('undefined'));await writeFile(`tmp/ministry-${language}.html`,`<!doctype html><html><meta charset="utf-8"><style>${ministryCss}</style>${html}</html>`)}
})


test('Excel optional taxi/private/other totals retain footer and grand total',async()=>{
 const {createMinistryWorkbook}=await import(pathToFileURL(path.resolve('tmp/ministry-test.mjs')).href)
 for(const types of [['تکسی'],['شخصی'],['تکسی','شخصی','Unknown']]){
  const contracts=types.map((type,i)=>({starts_on:'2026-09-01',contract_number:'AP'+i,contract_data:{plate_issue:type+' کابل',vehicle_type:type}}))
  const report=buildMinistryReport({start:'2026-09-01',end:'2026-09-30'},{contracts})
  const wb=await createMinistryWorkbook(report,'fa'),sheet=wb.worksheets[0],footer=types.length+6,grand=footer+5+types.length
  assert.equal(sheet.getCell('E'+grand).result,types.length)
  types.forEach((type,i)=>{assert.equal(sheet.getCell('E'+(footer+5+i)).result,1);assert.ok(sheet.getCell('A'+(footer+5+i)).isMerged)})
  assert.equal(sheet.pageSetup.printArea,`A1:K${grand+6}`)
  await wb.xlsx.writeBuffer()
 }
})

test('client private plate and separate bus totals survive printable and Excel exports',async()=>{
 const {createMinistryWorkbook}=await import(pathToFileURL(path.resolve('tmp/ministry-test.mjs')).href);
 const {default:Document}=await import(pathToFileURL(path.resolve('tmp/ministry-render.mjs')).href);
 const types=['شخصی-کابل','ب-کابل','ب-کابل','تکسی-کابل'];
 const report=buildMinistryReport({start:'2026-09-01',end:'2026-09-30'},{contracts:types.map((plate_issue,i)=>({starts_on:'2026-09-01',contract_number:'AP'+i,contract_data:{plate_issue,vehicle_type:i===1?'کاستر':i===2?'580-404':''}}))});
 const html=renderToStaticMarkup(React.createElement(Document,{report,language:'fa'}));
 assert.ok(html.includes('<bdi>شخصی</bdi>'));
 for(const label of ['شخصی','کاستر','تکسی','580-404'])assert.ok(html.includes('>'+label+'</td>'));
 assert.ok(!html.includes('>بس</td>'));
 const wb=await createMinistryWorkbook(report,'fa');const reread=new ExcelJS.Workbook();await reread.xlsx.load(await wb.xlsx.writeBuffer());
 const sheet=reread.worksheets[0];assert.equal(sheet.getCell('B6').value,'شخصی');assert.equal(sheet.getCell('D6').value,'کابل');
 const footer=types.length+6;
 for(const [offset,label] of [[1,'580-404'],[3,'کاستر'],[5,'تکسی'],[6,'شخصی']]){assert.equal(sheet.getCell('A'+(footer+offset)).value,label);assert.equal(sheet.getCell('E'+(footer+offset)).result,1)}
 assert.equal(sheet.getCell('E'+(footer+7)).result,4);
})
