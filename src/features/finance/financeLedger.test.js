import test from 'node:test'
import assert from 'node:assert/strict'
import { financeBalances, importFinanceRows } from './financeLedger.js'
const branches = [{ id: 'b', branch_name: 'RayanBalkh' }, { id: 'other', branch_name: 'Other' }]
const contracts = [{ id: 'a', contract_number: 'AP001', branch_id: 'b', contract_data: { total_amount_number: 5400 } }, { id: 'c', contract_number: 'AP002', branch_id: 'b', contract_data: { total_amount_number: 5400 } }, { id: 'd', contract_number: 'AP003', branch_id: 'other', contract_data: { total_amount_number: 2000 } }]
const context = { contracts, branches, technicians: [], employees: [], records: [], dateOf: () => '2026-09-08' }
const balance = records => financeBalances(contracts, records, branches, [])
test('existing excess on one contract reduces the branch total and other contract balance', () => {
  const [group, other] = balance([{ record_type: 'collection', contract_id: 'a', amount: 9400 }])
  assert.equal(group.received, 9400)
  assert.equal(group.remaining, 1400)
  assert.equal(group.contracts.reduce((sum, row) => sum + row.remaining, 0), 1400)
  assert.equal(other.remaining, 2000)
})
test('branch-only Excel payments reduce the branch outstanding balance', () => {
  const imported = importFinanceRows([{ Type: 'collection', Branch: ' rayanbalkh ', Amount: '9,400' }], context)
  assert.equal(imported[0].branch_id, 'b')
  assert.equal(balance(imported)[0].remaining, 1400)
})
test('contract matching trims spaces and ignores case', () => {
  const imported = importFinanceRows([{ Type: 'collection', Contract: ' ap001 ', Amount: 1000 }], context)
  assert.equal(imported[0].contract_id, 'a')
  assert.equal(balance(imported)[0].remaining, 9800)
})
test('branch balance subtracts its configured commission from every contract', () => {
  const branch = { id: 'b', branch_name: 'Farah', install_one_year_amount: 200 }
  const contract = { id: 'farah', contract_number: 'AP100', branch_id: 'b', contract_term_months: 12, contract_operation: 'installation', contract_data: { total_amount_number: 5400 } }
  const [group] = financeBalances([contract], [], [branch], [])
  assert.equal(group.contracts[0].commission, 200)
  assert.equal(group.contracts[0].total, 5200)
  assert.equal(group.remaining, 5200)
})
test('payments recorded before commission display changes never create a negative balance', () => {
  const branch = { id: 'b', install_one_year_amount: 250 }
  const contract = { id: 'farah', branch_id: 'b', contract_term_months: 12, contract_data: { total_amount_number: 5400 } }
  const [group] = financeBalances([contract], [{record_type:'collection',contract_id:'farah',amount:5400}], [branch], [])
  assert.equal(group.contracts[0].remaining, 0)
  assert.equal(group.remaining, 0)
})
test('unmatched and conflicting owners fail before insertion', () => {
  for (const row of [{ Branch: 'Unknown' }, {}, { Contract: 'AP001', Branch: 'Other' }]) {
    assert.throws(() => importFinanceRows([{ Type: 'collection', Amount: 500, ...row }], context), /Excel row 2/)
  }
})
test('multiple Excel rows account for earlier rows and existing receipts', () => {
  assert.throws(() => importFinanceRows([{ Type: 'collection', Branch: 'RayanBalkh', Amount: 6000 }, { Type: 'collection', Branch: 'RayanBalkh', Amount: 5000 }], context), /Excel row 3/)
  const records = [{ record_type: 'collection', contract_id: 'a', amount: 9400 }]
  const imported = importFinanceRows([{ Type: 'collection', Branch: 'RayanBalkh', Amount: 1400 }], { ...context, records })
  assert.equal(balance([...records, ...imported])[0].remaining, 0)
})

test('old technician excess cannot mark a newly created unpaid contract as paid', () => {
  const old = { id: 'old', contract_number: 'AP001098', technician_id: 'hussain', created_at: '2026-09-08T08:00:00Z', contract_data: { total_amount_number: 5400 } }
  const added = { ...old, id: 'new', contract_number: 'AP001099', created_at: '2026-09-08T10:00:00Z' }
  const records = [{ record_type: 'collection', contract_id: 'old', amount: 10800, created_at: '2026-09-08T09:00:00Z' }]
  const [group] = financeBalances([added, old], records, [], [{ id: 'hussain', full_name: 'Hussain' }])
  assert.equal(group.contracts.find(row => row.contract.id === 'new').received, 0)
  assert.equal(group.contracts.find(row => row.contract.id === 'new').remaining, 5400)
  assert.equal(group.remaining, 5400)
  const after = financeBalances([added, old], [...records, { record_type: 'collection', contract_id: 'new', amount: 1000, created_at: '2026-09-08T11:00:00Z' }], [], [])[0]
  assert.equal(after.contracts.find(row => row.contract.id === 'new').remaining, 4400)
})
