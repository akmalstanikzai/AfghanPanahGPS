// Capture callback intent before Supabase consumes and clears the URL fragment.
export function readRecoveryState(location){
 const query=new URLSearchParams(location.search),hash=new URLSearchParams(location.hash.replace(/^#/,''))
 const error=hash.get('error_description')||query.get('error_description')||hash.get('error')||query.get('error')||''
 return {active:query.get('auth')==='recovery'||query.get('type')==='recovery'||hash.get('type')==='recovery'||Boolean(error),error}
}
export function markRecoveryUrl(location,history){
 const url=new URL(location.href);url.searchParams.set('auth','recovery')
 history.replaceState({},'',url.pathname+url.search+url.hash)
}
