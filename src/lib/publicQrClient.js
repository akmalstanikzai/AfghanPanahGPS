import { createClient } from '@supabase/supabase-js'

// Public scanning is independent of the management app's login and recovery flow.
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
let client
const options = { auth: { storageKey: 'sahil-public-qr', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }

export async function lookupQrContract(number, signal) {
  if (!url || !key) throw new Error('Public contract lookup is not configured.')
  client ||= createClient(url, key, options)
  const { data, error } = await client.rpc('lookup_qr_contract', { qr_number: number }).abortSignal(signal)
  if (error) throw error
  return data
}
