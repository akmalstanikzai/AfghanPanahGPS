export const attachmentCategories = ['driving_license', 'card', 'notebook', 'driver_picture', 'car_registration']
export const attachmentAccept = 'image/jpeg,image/png,image/webp,application/pdf'
export const attachmentMaxBytes = 10 * 1024 * 1024

export async function attachmentRequest(input, { publicAccess = false, signal } = {}) {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('ATTACHMENTS_UNAVAILABLE')
  const headers = { apikey: key }
  if (!publicAccess) {
    // Public QR viewing must not initialize the management login/recovery flow.
    const { supabase } = await import('./supabase')
    const { data, error } = await supabase.auth.getSession()
    if (error || !data.session) throw new Error('AUTH_REQUIRED')
    headers.Authorization = `Bearer ${data.session.access_token}`
  }
  const multipart = input instanceof FormData
  if (!multipart) headers['Content-Type'] = 'application/json'
  let response
  try {
    response = await fetch(`${url}/functions/v1/contract-attachments`, { method: 'POST', headers, body: multipart ? input : JSON.stringify(input), signal })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('ATTACHMENTS_UNAVAILABLE')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.code || 'ATTACHMENTS_UNAVAILABLE')
  return data
}

export async function uploadContractAttachment(contractId, category, file) {
  if (!file.size || file.size > attachmentMaxBytes) throw new Error('FILE_TOO_LARGE')
  if (!attachmentAccept.split(',').includes(file.type)) throw new Error('INVALID_FILE')
  const body = new FormData()
  body.set('action', 'upload')
  body.set('contract_id', contractId)
  body.set('category', category)
  body.set('file', file)
  return attachmentRequest(body)
}
