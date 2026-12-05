import test from 'node:test'
import assert from 'node:assert/strict'
import {buildMinistryReport} from './ministry.js'
const contracts=[{branch_id:'b1'},{contract_data:{branch_id:'b2'}},{technician_id:'t'},{branch_id:null},{branch_id:'b2',technician_id:'t'}].map((c,i)=>({starts_on:'2026-09-09',contract_number:String(i),...c}))
const data={contracts,technicians:[{id:'t',branch_id:'b1'}]}
for(const [branchId,expected] of [['',5],['b1',2],['b2',2],['main',1],['missing',0]])test('Ministry branch '+(branchId||'All'),()=>{for(const ministryPeriod of ['weekly','monthly','yearly','custom']){const r=buildMinistryReport({start:'2026-09-01',end:'2026-09-30',branchId,ministryPeriod},data);assert.equal(r.ministry.rows.length,expected)}})
