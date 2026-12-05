import test from 'node:test'
import assert from 'node:assert/strict'
import { expiredContractNotifications } from './contractNotifications.js'

test('expired notifications include current expired contracts and stop after extension', () => {
  const records = [
    { id: 'expired', contract_number: 'AP1', expires_on: '2026-11-18' },
    { id: 'extended', contract_number: 'AP2', expires_on: '2026-11-17' },
    { id: 'renewal', contract_number: 'AP3', parent_contract_id: 'extended', expires_on: '2027-11-17' },
    { id: 'today', contract_number: 'AP4', expires_on: '2026-11-19' },
    { id: 'previous', contract_number: 'AP5', expires_on: '2026-11-10', finance_active: false },
    { id: 'invalid', contract_number: 'AP6', expires_on: '' },
  ]
  assert.deepEqual(expiredContractNotifications(records, '2026-11-19').map(record => record.id), ['expired'])
  assert.deepEqual(expiredContractNotifications(records, '2027-11-18').map(record => record.id), ['renewal', 'today', 'expired'])
})
