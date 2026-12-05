import {createClient} from '@supabase/supabase-js'
import {readFile} from 'node:fs/promises'
const oldEmail='admin@rayangps.af',newEmail='info@panahgps.com'
try{
 const env=await readFile(new URL('../.env',import.meta.url),'utf8')
 const url=env.match(/^VITE_SUPABASE_URL\s*=\s*["']?([^"'\s]+)["']?\s*$/m)?.[1]
 if(!url||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url))throw new Error('Project URL missing or invalid in .env.')
 let key='';for await(const chunk of process.stdin)key+=chunk
 key=key.trim();if(!key)throw new Error('Admin key required.')
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
 let original=null,target=null
 for(let page=1;;page++){
  const {data,error}=await client.auth.admin.listUsers({page,perPage:1000});if(error)throw error
  for(const user of data.users){if(user.email?.toLowerCase()===oldEmail)original=user;if(user.email?.toLowerCase()===newEmail)target=user}
  if(data.users.length<1000)break
 }
 if(!original)throw new Error('Original account not found. No changes made; check whether it was already updated.')
 if(target&&target.id!==original.id)throw new Error('New email already belongs to another user. No changes made.')
 const {data:fresh,error:readError}=await client.auth.admin.getUserById(original.id);if(readError)throw readError
 if(fresh.user.email?.toLowerCase()!==oldEmail)throw new Error('Account changed during review. No changes made.')
 const {data,error}=await client.auth.admin.updateUserById(original.id,{email:newEmail,email_confirm:true});if(error)throw error
 if(data.user.id!==original.id||data.user.email?.toLowerCase()!==newEmail)throw new Error('Unexpected response. Inspect the user before retrying.')
 console.log('SUCCESS: '+oldEmail+' -> '+newEmail+'; same user ID: '+data.user.id+'. Password unchanged.')
}catch(error){console.error('STOP: '+error.message);process.exitCode=1}
