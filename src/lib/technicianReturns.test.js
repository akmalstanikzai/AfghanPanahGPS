import test from 'node:test'
import assert from 'node:assert/strict'
import {remainingReturnRows} from './technicianReturns.js'
test('full SIM and device returns disappear even with stale assignment data',()=>{
 for(const kind of ['sim','device']) assert.deepEqual(remainingReturnRows([{id:'a',kind,quantity:1}],[{assignment_id:'a',kind,quantity:1,assignment_snapshot:{quantity:1}}]),[])
})
test('partial returns retain only the remainder without subtracting twice',()=>{
 const history=[{assignment_id:'a',kind:'sim',quantity:2,assignment_snapshot:{quantity:3}}]
 for(const quantity of [3,1]) assert.equal(remainingReturnRows([{id:'a',kind:'sim',quantity}],history)[0].quantity,1)
})
test('a new assignment of the same identifier remains returnable',()=>{
 assert.equal(remainingReturnRows([{id:'new',kind:'sim',quantity:1}],[{assignment_id:'old',kind:'sim',quantity:1,assignment_snapshot:{quantity:1}}]).length,1)
})
