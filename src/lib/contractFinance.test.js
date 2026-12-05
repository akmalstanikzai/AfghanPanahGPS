import assert from 'node:assert/strict'
import test from 'node:test'
import { companyBalances, financeSettings, paymentSummary } from './contractFinance.js'
import { financeBalances } from '../features/finance/financeLedger.js'
const contract = { id: 'a', branch_id: 'b', transportation_company_id: 'co', payment_responsibility: 'company', discount_amount: 400, contract_data: { total_amount_number: '5400', transportation_company_id: 'co' } }
const receipt = amount => ({ contract_id: 'a', record_type: 'collection', amount })
test('company discount changes internal total, never document data', () => {
  const before = JSON.stringify(contract.contract_data)
  assert.equal(paymentSummary(contract, []).total, 5000)
  assert.equal(financeSettings(contract).discount_amount, 400)
  assert.equal(JSON.stringify(contract.contract_data), before)
})
test('company statuses progress unpaid to partial paid to paid', () => {
  assert.equal(paymentSummary(contract, []).status, 'Unpaid')
  assert.equal(paymentSummary(contract, [receipt(1000)]).status, 'Partial paid')
  assert.equal(paymentSummary(contract, [receipt(1000), receipt(4000)]).status, 'Paid')
})
test('company debt and receipts never count against assigned branch', () => {
  assert.equal(financeBalances([contract], [receipt(1000)], [{ id: 'b' }], []).length, 0)
  const [group] = companyBalances([contract], [receipt(1000)], [{ id: 'co', name: 'Company' }])
  assert.deepEqual([group.total, group.received, group.remaining], [5000, 1000, 4000])
})
test('discount applies to assigned branch and previous versions are excluded', () => {
  const assigned = { ...contract, payment_responsibility: 'assigned' }
  assert.equal(financeBalances([assigned], [], [{ id: 'b' }], [])[0].remaining, 5000)
  assert.equal(companyBalances([{ ...contract, finance_active: false }], [], []).length, 0)
})
test('invalid discounts and initial payments are rejected', () => {
  for (const fields of [{ discount_amount: -1 }, { discount_amount: 5500 }, { initial_payment: 5001 }, { initial_payment: 'abc' }]) assert.throws(() => financeSettings({ ...contract, ...fields }))
  assert.throws(() => financeSettings({ ...contract, contract_data: { total_amount_number: '5400' } }))
})

test('payment dropdown uses discounted total for Paid, zero for Unpaid and validates partial amounts', () => {
  assert.equal(financeSettings({ ...contract, payment_status_selection: 'Paid' }).initial_payment, 5000)
  assert.equal(financeSettings({ ...contract, payment_status_selection: 'Unpaid', initial_payment: 1000 }).initial_payment, 0)
  assert.equal(financeSettings({ ...contract, payment_status_selection: 'Partial paid', initial_payment: 1000 }).initial_payment, 1000)
  assert.throws(() => financeSettings({ ...contract, payment_status_selection: 'Partial paid', initial_payment: 0 }))
  assert.throws(() => financeSettings({ ...contract, payment_status_selection: 'Partial paid', initial_payment: 5000 }))
})

test('Paid contract selection does not create a branch or technician receipt', () => {
  for (const assignment of [{ branch_id: 'branch' }, { technician_id: 'hussan' }]) {
    const settings = financeSettings({ ...contract, ...assignment, payment_responsibility: 'assigned', payment_status_selection: 'Paid', initial_payment: 5000 })
    assert.equal(settings.initial_payment, 0)
    const [group] = financeBalances([{ ...contract, ...assignment, branch_id: assignment.branch_id || null, ...settings }], [], [], [])
    assert.equal(group.remaining, 5000)
    assert.equal(group.received, 0)
  }
})
