import test from 'node:test'
import assert from 'node:assert/strict'
import { qrContractOptions } from './contractQr.js'
import { qrInventory } from './qrCodes.js'
const codes=[{id:'q1',number:'12345678'},{id:'q2',number:'23456789'},{id:'q3',number:'34567890'}]
const people=[{id:'t1',branch_id:'b1'},{id:'t2',branch_id:'b2'}]
const held=[{qr_code_id:'q1',technician_id:'t1'},{qr_code_id:'q2',technician_id:'t2'},{qr_code_id:'q3',technician_id:'t1',returned_on:'2026-12-01'}]
test('offers only available codes held by the selected technician or branch',()=>{
 assert.deepEqual(qrContractOptions(codes,held,people,[],{technician_id:'t1'}).map(code=>code.id),['q1'])
 assert.deepEqual(qrContractOptions(codes,held,people,[],{branch_id:'b2'}).map(code=>code.id),['q2'])
 assert.deepEqual(qrContractOptions(codes,held,people,[],{}),[])
})
test('retains saved selections, supports linear renewals and excludes codes already attached elsewhere',()=>{
 const contracts=[{id:'c1',qr_code_id:'q1',parent_contract_id:null},{id:'c2',qr_code_id:'q1',parent_contract_id:'c1'}]
 assert.equal(qrContractOptions(codes,held,people,contracts,{technician_id:'t1'}).length,0)
 assert.equal(qrContractOptions(codes,held,people,contracts,{technician_id:'t1'},{parentId:'c1'}).length,0,'do not offer a second renewal fork')
 assert.equal(qrContractOptions(codes,held,people,contracts,{technician_id:'t1'},{parentId:'c2'}).length,1)
 assert.equal(qrContractOptions(codes,[],people,contracts,{id:'c1',qr_code_id:'q1'}).length,1,'saved view keeps its selection')
})
test('linked stock remains visible as installed even if its technician assignment is deleted',()=>{
 const [code]=qrInventory(codes,[],people,[{id:'c1',qr_code_id:'q1',contract_number:'AP001',starts_on:'2026-12-01',finance_active:true}])
 assert.equal(code.contract.contract_number,'AP001')
 assert.equal(code.assignment,null)
})
