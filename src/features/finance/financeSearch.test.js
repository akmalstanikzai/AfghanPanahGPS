import test from 'node:test'
import assert from 'node:assert/strict'
import { financeContractLabel, matchesContractSearch, matchesFinanceRecord } from './financeSearch.js'
const contract = { contract_number: 'AP001145', contract_data: { plate_number: '1381-2' } }
test('finance label preserves the contract number and exact saved plate', () => {
 assert.equal(financeContractLabel(contract), 'AP001145 · 1381-2')
 assert.equal(financeContractLabel({contract_number:'AP1'}), 'AP1')
})
test('contract search supports contract, plate, localized digits and existing owner names', () => {
 for (const query of ['ap001145', '1381-2', '۱۳۸۱-۲', '١٣٨١-٢', 'Farah']) assert.equal(matchesContractSearch(query, contract, 'Farah'), true)
 assert.equal(matchesContractSearch('9999', contract, 'Farah'), false)
 assert.equal(matchesContractSearch('', contract), true)
})
test('history search finds employee salaries and contract collections independently', () => {
 const salary = {record_type:'salary', note:'Ahmad'}
 assert.equal(matchesFinanceRecord('ahmad', salary, 'Ahmad'), true)
 assert.equal(matchesFinanceRecord('1381', salary, 'Ahmad'), false)
 assert.equal(matchesFinanceRecord('1381', {contracts:contract}, ''), true)
 assert.equal(matchesFinanceRecord('محمد یوسف', salary, 'محمد يوسف'), true)
 assert.equal(matchesFinanceRecord('', salary, ''), true)
})

test('search ignores pasted direction marks, varied separators and extra spacing', () => {
 assert.equal(matchesContractSearch('1381-2', {contract_data:{plate_number:'۱۳۸۱–۲\u200f'}}), true)
 assert.equal(matchesContractSearch('13812', contract), true)
 assert.equal(matchesFinanceRecord('محمد یوسف', {}, 'محمد   یوسف'), true)
 assert.equal(matchesFinanceRecord('یوسف محمد', {}, 'محمد یوسف'), true)
 assert.equal(matchesContractSearch('089', {contract_data:{plate_number:'۰\u200e۸۹'}}), true)
})
