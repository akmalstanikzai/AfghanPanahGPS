import test from 'node:test'
import assert from 'node:assert/strict'
import { generateQrNumbers, publicQrUrl, QR_NUMBER_PATTERN } from './qrCodes.js'

test('generates batches of five distinct eight-digit numbers, excluding previous batches', () => {
  const previous = []
  for (let i = 0; i < 100; i++) {
    const batch = generateQrNumbers(previous)
    assert.equal(batch.length, 5)
    for (const number of batch) {
      assert.match(number, QR_NUMBER_PATTERN)
      assert.ok(!previous.includes(number))
      previous.push(number)
    }
  }
  assert.equal(new Set(previous).size, 500)
})

test('builds public scan URLs on the production website and rejects invalid numbers', () => {
  assert.equal(publicQrUrl('12345678'), 'https://verification.panahgps.com/scan/12345678')
  for (const number of ['123', '01234567', '123456789', '<script>']) {
    assert.throws(() => publicQrUrl(number))
  }
})

test('supports a single code and rejects unsupported batch sizes', () => {
  assert.equal(generateQrNumbers([], 1).length, 1)
  for (const count of [0, 2, -1, 100, '1']) assert.throws(() => generateQrNumbers([], count))
})

test('inventory uses only active assignments and restores returned codes', async () => {
  const { qrInventory } = await import('./qrCodes.js')
  const codes = [{id:'qr1',number:'12345678',url:'http://localhost:5173/scan/12345678'}, {id:'qr2',number:'23456789',url:'https://sahil-gps.vercel.app/scan/23456789'}, {id:'qr3',number:'34567890'}]
  const assignments = [
    {id:'old',qr_code_id:'qr1',technician_id:'tech1',returned_on:'2026-12-01'},
    {id:'new',qr_code_id:'qr1',technician_id:'tech2',returned_on:null},
    {id:'returned',qr_code_id:'qr2',technician_id:'tech1',returned_on:'2026-12-02'},
  ]
  const inventory = qrInventory(codes, assignments, [{id:'tech2',full_name:'Technician Two'}])
  assert.equal(inventory[0].url, 'https://verification.panahgps.com/scan/12345678')
  assert.equal(inventory[1].url, 'https://verification.panahgps.com/scan/23456789')
  assert.equal(inventory[0].assignment.id, 'new')
  assert.equal(inventory[0].assignment.technician.full_name, 'Technician Two')
  assert.deepEqual(inventory.filter(code => !code.assignment).map(code => code.id), ['qr2','qr3'])
})
