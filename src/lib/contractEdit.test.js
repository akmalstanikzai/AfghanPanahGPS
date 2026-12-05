import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {financeSettings} from './contractFinance.js'
const source=readFileSync(new URL('./contracts.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/export /g,'')
const original={id:'same-id',contract_number:'AP001087',updated_at:'stamp',language:'fa',starts_on:'2026-01-01',expires_on:'2027-01-01',branch_id:'b',technician_id:null,parent_contract_id:null,payment_responsibility:'assigned',transportation_company_id:null,discount_amount:0,initial_payment:0,contract_data:{owner_name:'Old name',total_amount_number:'5400',contract_type:'new',history_action:'new'},contract_type:'new'}
test('edit updates only changed data using original ID, preserves number and history',async()=>{let change,conditions=[];const query={update(p){change=p;return this},eq(...args){conditions.push(args);return this},select(){return this},async single(){return {data:{...original,...change},error:null}}};const api=new Function('supabase','financeSettings',source+';return {contractPayload,updateContract}');const {contractPayload,updateContract}=api({from:()=>query},financeSettings);const payload=contractPayload({...original,contract_data:{...original.contract_data,owner_name:'Correct name'}},'edit',original);const saved=await updateContract(payload,original);assert.equal(saved.id,original.id);assert.equal(saved.contract_number,original.contract_number);assert.deepEqual(Object.keys(change),['contract_data']);assert.equal(saved.contract_data.history_action,'new');assert.deepEqual(conditions,[['id','same-id'],['updated_at','stamp']])})
test('renewal still creates a new child, edit preserves existing parent',()=>{const {contractPayload}=new Function('supabase','financeSettings',source+';return {contractPayload}')({},financeSettings);assert.equal(contractPayload(original,'renewal',original).parent_contract_id,original.id);assert.equal(contractPayload(original,'edit',original).parent_contract_id,null)})

test('save entry point updates edits and never inserts viewed or existing contracts', async()=>{
 let inserts=0, updates=0, changes;
 const query={insert(p){inserts++;changes=p;return this},update(p){updates++;changes=p;return this},eq(){return this},select(){return this},async single(){return {data:{...original,...changes},error:null}}};
 const {saveContract}=new Function('supabase','financeSettings',source+';return {saveContract}')({from:()=>query},financeSettings);
 const edited={...original,contract_data:{...original.contract_data,owner_name:'Corrected'}};
 const saved=await saveContract(edited,'edit',original);
 assert.equal(saved.id,original.id);assert.equal(saved.contract_number,original.contract_number);
 assert.equal(updates,1);assert.equal(inserts,0);
 await assert.rejects(saveContract(edited,'view',original));
 await assert.rejects(saveContract(edited,'new',null));
 await assert.rejects(saveContract(edited,'edit',null));
 assert.equal(inserts,0);
 await saveContract({...original,id:undefined,contract_number:''},'new',null);
 await saveContract({...original,contract_number:'',contract_type:'renewal'},'renewal',original);
 assert.equal(inserts,2);
});

test('database rejects legacy edit inserts and keeps original row editable',async()=>{
 const {PGlite}=await import('@electric-sql/pglite');const db=new PGlite();
 try {
 await db.exec(`create table contracts(id int primary key,contract_number text,contract_data jsonb);
 insert into contracts values(1,'AP001087','{"history_action":"new","owner_name":"Old"}');`);
 const migration=readFileSync(new URL('../../supabase/migrations/202609120002_contract_edit_in_place.sql',import.meta.url),'utf8');
 await db.exec(migration);await db.exec(migration);
 await assert.rejects(db.exec(`insert into contracts values(2,'AP001088','{"history_action":"edit"}')`),/must update the original/);
 await db.exec(`update contracts set contract_data='{"history_action":"new","owner_name":"Corrected"}' where id=1`);
 const {rows}=await db.query('select * from contracts');assert.equal(rows.length,1);assert.equal(rows[0].contract_number,'AP001087');assert.equal(rows[0].contract_data.owner_name,'Corrected');
 await db.exec(`insert into contracts values(3,'AP001089','{"history_action":"renewal"}')`);
 }finally{await db.close()}
});

test('contract saves persist the selected QR code and allow explicit removal',()=>{
 const {contractPayload}=new Function('supabase','financeSettings',source+';return {contractPayload}')({},financeSettings)
 assert.equal(contractPayload({...original,qr_code_id:'saved-qr'},'new',null).qr_code_id,'saved-qr')
 assert.equal(contractPayload({...original,qr_code_id:null},'edit',original).qr_code_id,null)
 assert.equal(contractPayload({...original,qr_code_id:'saved-qr'},'renewal',original).qr_code_id,'saved-qr')
})
