import fs from 'node:fs';
const env=Object.fromEntries(fs.readFileSync('.env','utf8').split(/\r?\n/).filter(l=>l.includes('=')).map(l=>{const i=l.indexOf('=');return[l.slice(0,i).trim(),l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')]}));
const url=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_PUBLISHABLE_KEY;
const headers={apikey:key};
const result={time:new Date().toISOString(),anonymousTables:[],site:{}};
const site=await fetch('https://sahil-gps.vercel.app');const html=await site.text();
result.site.status=site.status;result.site.headers=Object.fromEntries(['strict-transport-security','x-frame-options','x-content-type-options','content-security-policy','referrer-policy'].map(k=>[k,site.headers.get(k)]));
const js=html.match(/src="([^"]+\.js)"/);if(js){const bundle=await(await fetch(new URL(js[1],'https://sahil-gps.vercel.app'))).text();result.site.matchesConfiguredBackend=bundle.includes(new URL(url).hostname)}
const names=new Set();for(const f of fs.readdirSync('supabase/migrations'))for(const m of fs.readFileSync('supabase/migrations/'+f,'utf8').matchAll(/create table (?:if not exists )?public\.(\w+)/gi))names.add(m[1]);
for(const table of names){const response=await fetch(url+'/rest/v1/'+table+'?select=*&limit=1',{headers});let body;try{body=await response.json()}catch{}result.anonymousTables.push({table,status:response.status,rowsReturned:Array.isArray(body)?body.length:null});}
const settings=await fetch(url+'/auth/v1/settings',{headers});if(settings.ok){const s=await settings.json();result.auth={disableSignup:s.disable_signup,mailerAutoconfirm:s.mailer_autoconfirm,externalEmail:s.external?.email};}
fs.writeFileSync('tmp/security-live.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
