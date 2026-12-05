import test from 'node:test'
import assert from 'node:assert/strict'
import { purchasePayload, parsePurchaseRows } from './purchases.js'
import { purchaseText } from './purchaseText.js'
const vendors=[{id:'vendor1',vendor_name:'Example'}]
const form={purchase_date:'2026-09-09',vendor_id:'vendor1',device_model:'M1',device_brand:'Brand',device_imei:'001234567890123',quantity:1,unit_price:100,other_expenses_per_device:20,payment_method:'cash'}
test('device identifier and costs',()=>{const r=purchasePayload(form,'device',vendors);assert.equal(r.device_imei,form.device_imei);assert.equal((r.unit_price+r.other_expenses_per_device)*r.quantity,120)})
test('invalid vendor, prices, quantity and date rejected',()=>{for(const patch of [{vendor_id:'missing'},{unit_price:-1},{quantity:0},{purchase_date:'2026-02-30'}])assert.throws(()=>purchasePayload({...form,...patch},'device',vendors))})
test('other has no vendor requirement',()=>assert.equal(purchasePayload({purchase_date:'2026-09-09',product_name:'Desk',quantity:1,unit_price:50},'other',[]).vendor_id,undefined))
test('localized imports and duplicate identifiers',()=>{for(const language of ['en','fa','ps']){const t=purchaseText(language),row=Object.fromEntries(Object.entries(form).map(([k,v])=>[t[k],k==='vendor_id'?'Example':k==='payment_method'?t.cash:v]));const parsed=parsePurchaseRows([row,row],'device',vendors);assert.equal(parsed.rows.length,1);assert.equal(parsed.errors[0].key,'duplicate')}})

test('devices require quantity one and SIM requires provider and whole quantity',()=>{assert.throws(()=>purchasePayload({...form,quantity:14},'device',vendors),/PURCHASE_DEVICE_QUANTITY/);assert.throws(()=>purchasePayload({...form,sim_number:'000123'},'sim',vendors));const sim=purchasePayload({...form,sim_number:'000123',sim_provider_name:'Provider',quantity:2},'sim',vendors);assert.equal(sim.sim_provider_name,'Provider');assert.equal(sim.sim_number,'000123');assert.throws(()=>purchasePayload({...form,sim_number:'123',sim_provider_name:'Provider',quantity:1.5},'sim',vendors),/PURCHASE_STOCK_QUANTITY/)})
