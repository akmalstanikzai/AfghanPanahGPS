import test from 'node:test'
import assert from 'node:assert/strict'
import { makeAttachmentHandler, fileType, maxFileBytes } from '../supabase/functions/contract-attachments/handler.js'
import { makeR2Storage } from '../supabase/functions/contract-attachments/storage.js'

const owner = '11111111-1111-4111-8111-111111111111', contract = '22222222-2222-4222-8222-222222222222', fileId = '33333333-3333-4333-8333-333333333333'
const pdf = new Uint8Array([37,80,68,70,45,49,46,55,10])
const file = { id: fileId, category: 'card', file_name: 'file.pdf', content_type: 'application/pdf', size_bytes: 10, object_key: `contracts/${owner}/${contract}/${fileId}` }

function mock({ owned = true, auth = true, insertFails = false, storageFails = false, ready = true } = {}) {
  const calls = []
  const query = table => {
    const filters = {}
    let operation = 'select', row
    const result = () => {
      calls.push({ table, operation, filters, row })
      if (table === 'contracts') return { data: owned ? { id: contract } : null, error: null }
      if (operation === 'insert') return { error: insertFails ? new Error('db failed') : null }
      if (operation === 'delete') return { error: null }
      return { data: filters.id ? file : [file], error: null }
    }
    const chain = {
      select() { return chain }, eq(key, value) { filters[key] = value; return chain }, order() { return chain },
      insert(value) { operation = 'insert'; row = value; return chain }, delete() { operation = 'delete'; return chain },
      maybeSingle: async () => result(), then(resolve, reject) { return Promise.resolve(result()).then(resolve, reject) },
    }
    return chain
  }
  const createClient = () => ({
    auth: { getUser: async () => ({ data: { user: auth ? { id: owner } : null }, error: null }) },
    from: query,
    rpc: async (name, args) => { calls.push({ rpc: name, args }); return { data: { contract_number: 'CURRENT', files: [file] }, error: null } },
  })
  const storage = {
    ready,
    put: async (...args) => { calls.push({ put: args }); if (storageFails) throw new Error('R2 failed') },
    remove: async key => { calls.push({ remove: key }); if (storageFails) throw new Error('R2 failed') },
    readUrl: async key => { calls.push({ sign: key }); return 'https://r2.example/signed' },
  }
  return { calls, handler: makeAttachmentHandler(createClient, storage, {}) }
}
const jsonRequest = (body, authenticated = true) => new Request('https://example.test/attachments', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(authenticated ? { Authorization: 'Bearer session' } : {}) }, body: JSON.stringify(body) })
function uploadRequest({ bytes = pdf, type = 'application/pdf', category = 'card', contractId = contract } = {}, authenticated = true) {
  const body = new FormData()
  for (const [key, value] of Object.entries({ action: 'upload', contract_id: contractId, category })) body.set(key, value)
  body.set('file', new Blob([bytes], { type }), 'document.pdf')
  return new Request('https://example.test/attachments', { method: 'POST', headers: authenticated ? { Authorization: 'Bearer session' } : {}, body })
}

test('public QR returns only signed metadata, no storage keys; public writes fail', async () => {
  const { handler, calls } = mock()
  const response = await handler(jsonRequest({ action: 'public-list', number: '12345678' }, false))
  assert.equal(response.status, 200)
  const result = await response.json()
  assert.equal(result.contract_number, 'CURRENT')
  assert.equal(result.files[0].url, 'https://r2.example/signed')
  assert.ok(!JSON.stringify(result).includes('object_key'))
  assert.equal(calls[0].rpc, 'lookup_qr_attachments')
  for (const action of ['list', 'remove']) assert.equal((await handler(jsonRequest({ action, contract_id: contract, id: fileId }, false))).status, 401)
  assert.equal((await handler(uploadRequest({}, false))).status, 401)
  assert.equal((await handler(jsonRequest({ action: 'public-list', number: 'bad' }, false))).status, 400)
  assert.equal(response.headers.get('cache-control'), 'no-store')
})

test('file uploads verify ownership and magic bytes, generate unique keys and store metadata after R2', async () => {
  const { handler, calls } = mock()
  assert.equal((await handler(uploadRequest())).status, 200)
  assert.equal((await handler(uploadRequest())).status, 200)
  const puts = calls.filter(call => call.put), inserts = calls.filter(call => call.operation === 'insert')
  assert.equal(puts.length, 2)
  assert.notEqual(puts[0].put[0], puts[1].put[0])
  assert.ok(puts[0].put[0].startsWith(`contracts/${owner}/${contract}/`))
  assert.equal(inserts[0].row.object_key, puts[0].put[0])
  assert.equal(inserts[0].row.owner_id, owner)
  assert.equal(inserts[0].row.size_bytes, pdf.length)
  assert.ok(calls.indexOf(puts[0]) < calls.indexOf(inserts[0]))
  const denied = mock({ owned: false })
  assert.equal((await denied.handler(uploadRequest())).status, 404)
  assert.ok(!denied.calls.some(call => call.put))
  const invalidAuth = mock({ auth: false })
  assert.equal((await invalidAuth.handler(uploadRequest())).status, 401)
  for (const input of [{ bytes: new TextEncoder().encode('<html>unsafe</html>') }, { type: 'image/png' }, { category: 'other' }]) {
    assert.equal((await handler(uploadRequest(input))).status, 400)
  }
  assert.equal((await handler(uploadRequest({ bytes: new Uint8Array(maxFileBytes + 1) }))).status, 413)
  assert.equal(fileType(new Uint8Array([137,80,78,71,13,10,26,10])), 'image/png')
  assert.equal(fileType(new Uint8Array([255,216,255])), 'image/jpeg')
  assert.equal(fileType(new TextEncoder().encode('RIFF1234WEBP')), 'image/webp')
})

test('failed metadata inserts clean up R2; failed R2 writes never create metadata', async () => {
  const failed = mock({ insertFails: true })
  assert.equal((await failed.handler(uploadRequest())).status, 503)
  assert.equal(failed.calls.find(call => call.remove).remove, failed.calls.find(call => call.put).put[0])
  const storage = mock({ storageFails: true })
  assert.equal((await storage.handler(uploadRequest())).status, 503)
  assert.ok(!storage.calls.some(call => call.operation === 'insert'))
  const unconfigured = mock({ ready: false })
  assert.equal((await unconfigured.handler(uploadRequest())).status, 503)
})

test('removal is scoped to caller and contract; R2 failures preserve metadata for retry', async () => {
  const { handler, calls } = mock()
  assert.equal((await handler(jsonRequest({ action: 'remove', contract_id: contract, id: fileId, owner_id: 'forged' }))).status, 200)
  const selection = calls.find(call => call.table === 'contract_attachments' && call.operation === 'select')
  assert.deepEqual(selection.filters, { id: fileId, contract_id: contract, owner_id: owner })
  assert.equal(calls.find(call => call.remove).remove, file.object_key)
  assert.ok(calls.find(call => call.operation === 'delete'))
  const denied = mock({ owned: false })
  assert.equal((await denied.handler(jsonRequest({ action: 'remove', contract_id: contract, id: fileId }))).status, 404)
  assert.ok(!denied.calls.some(call => call.remove))
  const failure = mock({ storageFails: true })
  assert.equal((await failure.handler(jsonRequest({ action: 'remove', contract_id: contract, id: fileId }))).status, 503)
  assert.ok(!failure.calls.some(call => call.operation === 'delete'))
})

test('R2 adapter uses signed GET with five-minute expiry and retains MIME/disposition', async () => {
  const calls = []
  class Aws {
    async sign(url, options) { calls.push({ url, options }); return new Request(url) }
    async fetch(url, options) { calls.push({ url, options }); return new Response(null, { status: 204 }) }
  }
  const storage = makeR2Storage(Aws, { endpoint: 'https://account.r2.cloudflarestorage.com/', bucket: 'sahilgps', accessKeyId: 'test', secretAccessKey: 'test' })
  const url = new URL(await storage.readUrl('contracts/path/id', 'application/pdf', 'سند.pdf'))
  assert.equal(url.pathname, '/sahilgps/contracts/path/id')
  assert.equal(url.searchParams.get('X-Amz-Expires'), '300')
  assert.equal(url.searchParams.get('response-content-type'), 'application/pdf')
  assert.ok(url.searchParams.get('response-content-disposition').includes("filename*=UTF-8''"))
  assert.equal(calls[0].options.aws.signQuery, true)
  await storage.put('contracts/path/id', pdf, 'application/pdf')
  assert.equal(calls[1].options.headers['Cache-Control'], 'private, no-store')
  await storage.remove('contracts/path/id')
  assert.equal(calls[2].options.method, 'DELETE')
})
