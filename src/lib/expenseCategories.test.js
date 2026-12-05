import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultExpenseCategory, expenseCategories, validExpenseCategories } from './expenseCategories.js'

test('expense categories are unique and include the legacy fallback',()=>{
 assert.equal(expenseCategories.length,20)
 assert.equal(new Set(expenseCategories).size,20)
 assert.ok(expenseCategories.includes(defaultExpenseCategory))
 assert.equal(validExpenseCategories([]),true)
 assert.equal(validExpenseCategories(['Fuel','Office Rent']),true)
 assert.equal(validExpenseCategories(['Unknown']),false)
})
