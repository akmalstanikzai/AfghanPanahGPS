import test from 'node:test'
import assert from 'node:assert/strict'
import {stockPayload,stockBalances} from './stock.js'
const device={received_on:'2026-09-09',device_model:'A',device_brand:'B',device_imei:'00123',quantity:1}
test('one IMEI is one device, identifiers retain leading zeros',()=>{assert.equal(stockPayload(device,'device').device_imei,'00123');assert.equal(stockPayload({...device,quantity:''},'device').quantity,1);for(const quantity of [0,1.5,14])assert.throws(()=>stockPayload({...device,quantity},'device'),/deviceQuantity/)})
test('duplicate IMEIs rejected against stock and current import batch',()=>{const first=stockPayload(device,'device');assert.throws(()=>stockPayload({...device,device_imei:' 00123 '},'device',[first]),/duplicateDevice/);assert.equal(stockPayload({...device,device_imei:'00999'},'device',[first]).quantity,1)})
test('legacy repeated IMEIs and inflated quantities count as one with original total retained',()=>{const base={kind:'device',device_imei:'00123'};const rows=stockBalances([{...base,quantity:14},{...base,quantity:1}],[]);assert.equal(rows[0].quantity,1);assert.equal(rows[0].available,1);assert.equal(rows[0].recordedQuantity,15)})
test('sold device cannot be available; contradictory historic assignments remain visible',()=>{const base={kind:'device',device_imei:'00123'};assert.equal(stockBalances([{...base,quantity:14}],[],[{device_imei:'00123',quantity:1}])[0].available,0);assert.equal(stockBalances([{...base,quantity:14}],[{...base,quantity:2}])[0].available,-1)})
test('SIM stock keeps existing quantity behavior',()=>{const rows=stockBalances([{kind:'sim',sim_number:'123',quantity:10}],[{kind:'sim',sim_number:'123',quantity:3}]);assert.equal(rows[0].available,7)})
