import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {makeDeleteHandler,deletionTables} from '../supabase/functions/secure-delete/handler.js'
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',id='33333333-3333-4333-8333-333333333333',requestId='44444444-4444-4444-8444-444444444444'
function mocks(passwordWorks=true,mismatch=false){const calls=[];let count=0;return {calls,client:()=>{count++;if(count===1)return{auth:{getUser:async()=>({data:{user:{id:owner,email:'owner@example.com'}}})}};if(count===2)return{auth:{signInWithPassword:async credentials=>{calls.push(credentials.email);return passwordWorks?{data:{user:{id:mismatch?other:owner},session:{}},error:null}:{data:{},error:{message:'bad'}}},signOut:async()=>({})}};return{rpc:async(name,args)=>{calls.push(args);return{data:1,error:null}}}}}}
const req=body=>new Request('https://example.com/delete',{method:'POST',headers:{Authorization:'Bearer existing-session','Content-Type':'application/json'},body:JSON.stringify({table:'expenses',ids:[id],password:'entered-password',requestId,...body})})
test('wrong passwords and another verified identity never call deletion RPC',async()=>{for(const [works,mismatch]of [[false,false],[true,true]]){const mock=mocks(works,mismatch);const response=await makeDeleteHandler(mock.client,{})(req());assert.equal(response.status,403);assert.equal(mock.calls.length,1)}})
test('verified caller identity controls deletion, not supplied user or email',async()=>{const mock=mocks();const response=await makeDeleteHandler(mock.client,{})(req({owner_id:other,email:'attacker@example.com'}));assert.equal(response.status,200);assert.equal(mock.calls[0],'owner@example.com');assert.equal(mock.calls[1].p_owner,owner);assert.ok(!(await response.text()).includes('entered-password'))})
test('invalid tables and missing session are rejected before authentication',async()=>{const handler=makeDeleteHandler(()=>{throw Error('must not call')},{});assert.equal((await handler(req({table:'auth.users'}))).status,400);assert.equal((await handler(new Request('https://example.com',{method:'POST'}))).status,401)})
test('database blocks direct deletion, cross-account batches and cascades; retries are idempotent',async()=>{const db=new PGlite();try{
 await db.exec(`create role authenticated;create role anon;create role service_role;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select '${owner}'::uuid$$;insert into auth.users values('${owner}'),('${other}');`)
 for(const table of deletionTables)await db.exec(`create table public.${table}(id uuid primary key,owner_id uuid,contract_data jsonb,kind text,device_imei text,sim_number text);grant all on public.${table} to authenticated;`)
 await db.exec('alter table branch_device_assignments add column branch_id uuid references branches(id) on delete cascade')
 await db.exec(await readFile('supabase/migrations/202609090005_secure_deletion.sql','utf8'))
 await db.exec(`insert into expenses(id,owner_id) values('${id}','${owner}'),('${other}','${other}');set role authenticated;`)
 await assert.rejects(db.exec('delete from expenses'),/permission denied/)
 await assert.rejects(db.exec(`select password_verified_delete('${owner}','expenses',array['${id}']::uuid[],'${requestId}')`),/permission denied/)
 await db.exec('reset role')
 await assert.rejects(db.exec(`select password_verified_delete('${owner}','expenses',array['${id}','${other}']::uuid[],'${requestId}')`),/RECORDS_CHANGED/)
 assert.equal((await db.query('select * from expenses')).rows.length,2)
 const remove=`select password_verified_delete('${owner}','expenses',array['${id}']::uuid[],'${requestId}') as count`
 assert.equal((await db.query(remove)).rows[0].count,1);assert.equal((await db.query(remove)).rows[0].count,1)
 await db.exec(`insert into branches(id,owner_id) values('${id}','${owner}');insert into branch_device_assignments(id,owner_id,branch_id) values('${other}','${owner}','${id}')`)
 await assert.rejects(db.exec(`select password_verified_delete('${owner}','branches',array['${id}']::uuid[],gen_random_uuid())`),/LINKED_RECORDS/)
 assert.equal((await db.query('select * from branches')).rows.length,1)
 }finally{await db.close()}})
