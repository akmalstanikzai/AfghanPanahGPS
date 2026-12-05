import test from 'node:test';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';import {readFileSync} from 'node:fs';import {build} from 'esbuild';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {pathToFileURL} from 'node:url';import path from 'node:path';import {withInventoryDevice} from '../src/lib/contractDevice.js';
test('database overwrites stale/spoofed model from same-owner IMEI, including edits',async()=>{const db=new PGlite();try{
await db.exec(`create role authenticated;create role anon;create table inventory_stock(id uuid primary key,owner_id uuid,kind text,device_imei text,device_model text);create table contracts(owner_id uuid,contract_data jsonb);insert into inventory_stock values('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','device','864035054764932','403CD');`);
await db.exec(readFileSync('supabase/migrations/202609270001_contract_device_model.sql','utf8'));
await db.exec(`insert into contracts values('22222222-2222-4222-8222-222222222222','{"imei":"864035054764932","device_type":"FMC920","total_amount_number":"5400"}')`);
let data=(await db.query('select contract_data from contracts')).rows[0].contract_data;assert.equal(data.device_type,'403CD');assert.equal(data.total_amount_number,'5400');
await db.exec(`update contracts set contract_data=contract_data||'{"device_type":"WRONG"}'`);assert.equal((await db.query('select contract_data from contracts')).rows[0].contract_data.device_type,'403CD');
await db.exec(`update contracts set owner_id='33333333-3333-4333-8333-333333333333'`);assert.equal((await db.query('select contract_data from contracts')).rows[0].contract_data.device_type,'');
}finally{await db.close()}});
test('printed document renders 403CD for the reported IMEI and no fixed FMC920',async()=>{
const output=path.resolve('tmp/device-document-test.mjs');await build({entryPoints:['src/components/ContractDocument.tsx'],outfile:output,bundle:true,platform:'node',format:'esm',packages:'external',define:{'import.meta.env.BASE_URL':'"/"'}});
const {ContractDocument}=await import(pathToFileURL(output).href);
const record=withInventoryDevice({contract_number:'AP001145',contract_data:{imei:'864035054764932',device_type:'FMC920'}},[{id:'stock',kind:'device',device_imei:'864035054764932',device_model:'403CD'}]);
const html=renderToStaticMarkup(React.createElement(ContractDocument,{contract:record}));assert.ok(html.includes('403CD'));assert.ok(html.includes('864035054764932'));assert.ok(!html.includes('FMC920'));
});
