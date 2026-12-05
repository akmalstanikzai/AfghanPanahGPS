import { readRecoveryState, markRecoveryUrl } from './recoveryState'
import { createClient } from '@supabase/supabase-js'

export const recoveryState = typeof window==='undefined'?{active:false,error:''}:readRecoveryState(window.location)
if(recoveryState.active && typeof window!=='undefined')markRecoveryUrl(window.location,window.history)

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Kept nullable so the design can still be previewed before credentials are added.
export const supabase = supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null

// Register immediately so recovery events cannot be missed while React loads.
if(supabase)supabase.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){recoveryState.active=true;recoveryState.error='';if(typeof window!=='undefined')markRecoveryUrl(window.location,window.history)}})
