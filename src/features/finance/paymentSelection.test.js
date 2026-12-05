import test from 'node:test'
import assert from 'node:assert/strict'
import { allocateSelectedPayment, selectedPaymentRemaining, selectedPaymentRows } from './paymentSelection.js'

const rows = [
  {contract:{id:'a'},remaining:5150},
  {contract:{id:'b'},remaining:2000},
  {contract:{id:'paid'},remaining:0}
]

test('selected totals include only unpaid selected contracts',()=>{
 assert.deepEqual(selectedPaymentRows(rows,['paid','b']).map(item=>item.contract.id),['b'])
 assert.equal(selectedPaymentRemaining(rows,['a','b']),7150)
})

test('partial payments leave equal balances across selected contracts',()=>{
 assert.deepEqual(allocateSelectedPayment(rows,['a','b'],6000).map(item=>[item.row.contract.id,item.amount]),[['a',4575],['b',1425]])
 assert.deepEqual(allocateSelectedPayment(rows,['b'],2001),[])
})

test('five equal contracts each keep one fifth of the unpaid balance',()=>{
 const five=Array.from({length:5},(_,index)=>({contract:{id:String(index)},remaining:5200}))
 const allocations=allocateSelectedPayment(five,five.map(row=>row.contract.id),25500)
 assert.deepEqual(allocations.map(item=>item.amount),[5100,5100,5100,5100,5100])
 assert.deepEqual(allocations.map((item,index)=>five[index].remaining-item.amount),[100,100,100,100,100])
})

test('a smaller existing balance is never increased to make balances equal',()=>{
 const uneven=[{contract:{id:'small'},remaining:100},{contract:{id:'large'},remaining:1000}]
 assert.deepEqual(allocateSelectedPayment(uneven,['small','large'],100).map(item=>[item.row.contract.id,item.amount]),[['large',100]])
})
