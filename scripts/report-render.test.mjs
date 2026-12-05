import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {buildReport} from '../src/lib/reporting.js'
import {reportText} from '../src/lib/reportText.js'
test('reports render all languages, notes, filters and escaped data',async()=>{
 await mkdir('tmp',{recursive:true});const output=path.resolve('tmp/report-render-test.mjs')
 await build({entryPoints:['src/features/reporting/ReportingPage.jsx'],outfile:output,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',define:{'import.meta.env':'{}'}})
 const {ReportDocument,reportCss}=await import(pathToFileURL(output).href)
 const report=buildReport('installations',{allTime:false,start:'2026-09-01',end:'2026-09-09'},{branches:[{id:'b',branch_name:'Kabul'}],contracts:[{id:'c',branch_id:'b',starts_on:'2026-09-09',contract_number:'AP001099',contract_term_months:12,contract_data:{plate_number:'123 Kabul',imei:'001234567890123',company_name:'Example <script>'}},{id:'r',branch_id:'b',starts_on:'2026-09-08',contract_number:'AP001098',contract_operation:'update',contract_term_months:6,contract_data:{plate_number:'124 Kabul',total_amount_number:'5400'}}]})
 for(const language of ['en','fa','ps']){const t=reportText(language);for(const section of report.sections){assert.ok(t[section.title]);for(const key of section.columns)assert.ok(t[key])}const html=renderToStaticMarkup(React.createElement(ReportDocument,{report,language}));assert.ok(html.includes('AP001099'));assert.ok(html.includes('AP001098'));assert.ok(html.includes('2026-09-01'));assert.ok(html.includes(t.branchContractsNote));assert.ok(html.includes(t.renewalsByBranch));assert.ok(!html.includes('<script>'));assert.ok(!html.includes('undefined'));await writeFile(`tmp/report-${language}.html`,`<!doctype html><html><meta charset="utf-8"><style>${reportCss}</style>${html}</html>`)}
})
