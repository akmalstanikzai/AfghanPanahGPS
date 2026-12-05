import { createClient } from 'npm:@supabase/supabase-js@2'
export const deletionTables = new Set(['customers','transportation_companies','vendors','vendor_purchases','contracts','branches','technicians','employees','expenses','finance_records','inventory_stock','sales','generated_reports','branch_device_assignments','branch_sim_assignments','technician_device_assignments','technician_sim_assignments'])
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'}
export function makeDeleteHandler(createClient,env){return async request=>{
 const reply=(status,code,extra={})=>new Response(JSON.stringify({code,...extra}),{status,headers:{...cors,'Content-Type':'application/json'}})
 if(request.method==='OPTIONS')return new Response('ok',{headers:cors})
 if(request.method!=='POST')return reply(405,'INVALID_REQUEST')
 const token=request.headers.get('Authorization')?.replace(/^Bearer\s+/i,'');if(!token)return reply(401,'AUTH_REQUIRED')
 try{
 const {table,ids,password,requestId}=await request.json()
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
 if(!deletionTables.has(table)||!Array.isArray(ids)||ids.length<1||ids.length>100||new Set(ids).size!==ids.length||!ids.every(id=>typeof id==='string'&&uuid.test(id))||!uuid.test(requestId || '')||typeof password!=='string'||!password||password.length>1024)return reply(400,'INVALID_SELECTION')
 const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}
 const auth=createClient(env.url,env.anon,options)
 const {data:caller,error:callerError}=await auth.auth.getUser(token)
 if(callerError||!caller.user?.email)return reply(401,'AUTH_REQUIRED')
 const verifier=createClient(env.url,env.anon,options)
 const {data:verified,error:verifyError}=await verifier.auth.signInWithPassword({email:caller.user.email,password})
 if(verifyError||verified.user?.id!==caller.user.id){if(verified.session)await verifier.auth.signOut({scope:'local'});return reply(403,'PASSWORD_INCORRECT')}
 try{
 const admin=createClient(env.url,env.service,options)
 const {data,error}=await admin.rpc('password_verified_delete',{p_owner:caller.user.id,p_table:table,p_ids:ids,p_request:requestId})
 if(error){const code=['LINKED_RECORDS','RECORDS_CHANGED','INVALID_SELECTION'].find(c=>error.message.includes(c));return reply(409,code || 'DELETE_FAILED')}
 return reply(200,'DELETED',{count:data})
 }finally{await verifier.auth.signOut({scope:'local'})}
 }catch{return reply(400,'DELETE_FAILED')}
}}

Deno.serve(makeDeleteHandler(createClient,{url:Deno.env.get('SUPABASE_URL')!,anon:Deno.env.get('SUPABASE_ANON_KEY')!,service:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!}))
