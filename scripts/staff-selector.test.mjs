import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdir, unlink, readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
test('contract selector disables inactive, hides suspended, and leaves the printable document boundary unchanged',async()=>{
 await mkdir('tmp',{recursive:true});const file=path.resolve('tmp/staff-selector-test.mjs')
 await build({entryPoints:['src/features/contracts/ContractPage.jsx'],outfile:file,bundle:true,format:'esm',platform:'node',packages:'external',define:{'import.meta.env.BASE_URL':'"/"'}})
 try {
 const {default:Page,INITIAL_CONTRACT}=await import(pathToFileURL(file).href)
 const technicians=['active','inactive','suspended'].map(status=>({id:status,full_name:status+' Person',technician_code:status,status,branch_id:null}))
 const html=renderToStaticMarkup(React.createElement(Page,{contract:INITIAL_CONTRACT,setContract(){},references:{owners:[],companies:[],branches:[],technicians}}))
 assert.match(html,/<option value="inactive" disabled="" style="color:#64748b;background-color:#e2e8f0">/)
 assert.match(html,/<option value="active">/)
 assert.doesNotMatch(html,/<option[^>]*value="suspended"/)
 const source=await readFile('src/features/contracts/ContractPage.jsx','utf8'),baseline=execFileSync('git',['show','HEAD:src/features/contracts/ContractPage.jsx']).toString()
 const printable=s=>s.slice(s.indexOf('{/* Printable document used by PDF export */}')).replace(/\r\n/g,'\n')
 assert.equal(printable(source),printable(baseline).replace('contract={contract}','contract={printableContract}'))
 } finally {await unlink(file)}
})
