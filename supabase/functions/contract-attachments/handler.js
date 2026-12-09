export const categories = ['driving_license', 'card', 'notebook', 'driver_picture', 'car_registration']
export const maxFileBytes = 10 * 1024 * 1024
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
const columns = 'id,category,file_name,content_type,size_bytes,created_at,object_key'
const fail = (code, status = 400) => Object.assign(new Error(code), { status })

export function fileType(bytes) {
  const starts = signature => signature.every((value, index) => bytes[index] === value)
  if (starts([0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (starts([137, 80, 78, 71, 13, 10, 26, 10])) return 'image/png'
  if (starts([37, 80, 68, 70, 45])) return 'application/pdf'
  if (starts([82, 73, 70, 70]) && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp'
  return null
}

// Bound the body even when Content-Length is omitted or incorrect.
async function readBody(request, limit) {
  if (Number(request.headers.get('content-length')) > limit) throw fail('FILE_TOO_LARGE', 413)
  const reader = request.body?.getReader()
  if (!reader) throw fail('INVALID_REQUEST')
  let size = 0
  const parts = []
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.length
      if (size > limit) { await reader.cancel(); throw fail('FILE_TOO_LARGE', 413) }
      parts.push(value)
    }
  } finally { reader.releaseLock() }
  return new Blob(parts)
}

export function makeAttachmentHandler(createClient, storage, env) {
  return async request => {
    const reply = (status, data) => new Response(JSON.stringify(data), {
      status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    })
    if (request.method === 'OPTIONS') return new Response('ok', { headers: cors })
    if (request.method !== 'POST') return reply(405, { code: 'INVALID_REQUEST' })
    try {
      const multipart = request.headers.get('content-type')?.startsWith('multipart/form-data')
      // Authenticate uploads before buffering file data.
      const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
      let caller
      const authenticate = async () => {
        if (!token) throw fail('AUTH_REQUIRED', 401)
        const auth = createClient(env.url, env.anon, options)
        const { data, error } = await auth.auth.getUser(token)
        if (error || !data?.user) throw fail('AUTH_REQUIRED', 401)
        return data.user
      }
      if (multipart) caller = await authenticate()
      const body = await readBody(request, multipart ? maxFileBytes + 64 * 1024 : 4096)
      let form = null
      if (multipart) {
        try { form = await new Response(body, { headers: { 'Content-Type': request.headers.get('content-type') } }).formData() }
        catch { throw fail('INVALID_REQUEST') }
      }
      let input
      try { input = form ? Object.fromEntries(form) : JSON.parse(await body.text()) } catch { throw fail('INVALID_REQUEST') }
      const { action, contract_id: contractId } = input || {}
      if (!['public-list', 'list', 'upload', 'remove'].includes(action) || (action === 'upload') !== Boolean(multipart)) throw fail('INVALID_REQUEST')
      const admin = createClient(env.url, env.service, options)
      const signed = async files => {
        if (files.length && !storage.ready) throw fail('STORAGE_NOT_CONFIGURED', 503)
        return Promise.all(files.map(async ({ object_key, ...file }) => ({ ...file, url: await storage.readUrl(object_key, file.content_type, file.file_name) })))
      }
      if (action === 'public-list') {
        if (!/^[1-9]\d{7}$/.test(input.number || '')) throw fail('INVALID_QR')
        const { data, error } = await admin.rpc('lookup_qr_attachments', { qr_number: input.number })
        if (error) throw fail('ATTACHMENTS_UNAVAILABLE', 503)
        return reply(200, { contract_number: data?.contract_number || null, files: await signed(data?.files || []) })
      }
      caller ||= await authenticate()
      if (!uuid.test(contractId || '')) throw fail('INVALID_REQUEST')
      const { data: contract, error: contractError } = await admin.from('contracts').select('id').eq('id', contractId).eq('owner_id', caller.id).maybeSingle()
      if (contractError) throw fail('ATTACHMENTS_UNAVAILABLE', 503)
      if (!contract) throw fail('CONTRACT_NOT_FOUND', 404)
      if (action === 'list') {
        const { data, error } = await admin.from('contract_attachments').select(columns).eq('contract_id', contractId).eq('owner_id', caller.id).order('created_at').order('id')
        if (error) throw fail('ATTACHMENTS_UNAVAILABLE', 503)
        return reply(200, { files: await signed(data || []) })
      }
      if (!storage.ready) throw fail('STORAGE_NOT_CONFIGURED', 503)
      if (action === 'upload') {
        const file = input.file
        if (!categories.includes(input.category) || !file || typeof file.arrayBuffer !== 'function') throw fail('INVALID_FILE')
        if (!file.size || file.size > maxFileBytes) throw fail('FILE_TOO_LARGE', 413)
        const bytes = new Uint8Array(await file.arrayBuffer())
        const type = fileType(bytes)
        if (!type || (file.type && file.type !== type && file.type !== 'application/octet-stream')) throw fail('INVALID_FILE')
        const id = crypto.randomUUID()
        const key = `contracts/${caller.id}/${contractId}/${id}`
        const name = String(file.name || 'document').replace(/[\x00-\x1f\x7f/\\]/g, '_').slice(0, 200)
        await storage.put(key, bytes, type)
        const { error } = await admin.from('contract_attachments').insert({ id, owner_id: caller.id, contract_id: contractId, category: input.category, file_name: name, content_type: type, size_bytes: bytes.length, object_key: key })
        if (error) {
          try { await storage.remove(key) } catch { console.error('Attachment upload cleanup failed', id) }
          throw fail('UPLOAD_FAILED', 503)
        }
        return reply(200, { code: 'UPLOADED' })
      }
      if (!uuid.test(input.id || '')) throw fail('INVALID_REQUEST')
      const { data: file, error } = await admin.from('contract_attachments').select('id,object_key').eq('id', input.id).eq('contract_id', contractId).eq('owner_id', caller.id).maybeSingle()
      if (error) throw fail('ATTACHMENTS_UNAVAILABLE', 503)
      if (!file) throw fail('FILE_NOT_FOUND', 404)
      await storage.remove(file.object_key)
      const removed = await admin.from('contract_attachments').delete().eq('id', file.id).eq('owner_id', caller.id)
      if (removed.error) throw fail('REMOVE_FAILED', 503)
      return reply(200, { code: 'REMOVED' })
    } catch (error) {
      return reply(error.status || 503, { code: error.status ? error.message : 'STORAGE_ERROR' })
    }
  }
}
