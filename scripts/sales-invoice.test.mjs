import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
test('invoice renders safely in all languages with contacts and signature',async()=>{
 await mkdir('tmp',{recursive:true});const output=path.resolve('tmp/sales-invoice-test.mjs')
 await build({entryPoints:['src/features/sales/SalesPage.jsx'],outfile:output,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',define:{'import.meta.env':'{}'}})
 const {SaleInvoice,invoiceCss}=await import(pathToFileURL(output).href)
 const sale={issuer_name:'Example GPS Company',issuer_phone:'+93 700 000 000',issuer_email:'office@example.com',issuer_address:'Office address',invoice_number:'INV0000001',sale_date:'2026-09-09',customer_name:'Buyer <script>',company_name:'Transport Company',phone_number:'0700000000',email:'buyer@example.com',address:'Customer address',product_name:'GPS Device Model A',device_imei:'001234567890123',quantity:2,unit_price:1500,subtotal:3000}
 for(const language of ['en','fa','ps']){const html=renderToStaticMarkup(React.createElement(SaleInvoice,{sale,language}));assert.ok(html.includes('INV0000001'));assert.ok(html.includes('3,000.00'));assert.ok(html.includes('office@example.com'));assert.ok(html.includes('class="signature"'));assert.ok(!html.includes('<script>'));assert.ok(html.includes(language==='en'?'dir="ltr"':'dir="rtl"'));await writeFile(`tmp/sales-invoice-${language}.html`,`<!doctype html><html><meta charset="utf-8"><style>${invoiceCss}</style>${html}</html>`)}
})
