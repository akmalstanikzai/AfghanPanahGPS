import test from 'node:test'
import assert from 'node:assert/strict'
import {ministryRange,solarDate,solarParts,buildMinistryReport,ministryTotals} from './ministry.js'
test('Solar Hijri weekly, monthly and yearly boundaries',()=>{
 assert.equal(solarDate('2026-08-29'),'1405/06/07')
 assert.deepEqual(ministryRange('2026-08-31','weekly'),{start:'2026-08-29',end:'2026-09-03'})
 const month=ministryRange('2026-08-31','monthly');assert.equal(solarDate(month.start),'1405/06/01');assert.equal(solarDate(month.end),'1405/06/31')
 const year=ministryRange('2026-08-31','yearly');assert.equal(solarDate(year.start),'1405/01/01');assert.equal(solarParts(year.end).month,12);assert.ok([29,30].includes(solarParts(year.end).day))
})
test('Ministry maps live fields, counts renewals, and excludes superseded records',()=>{
 const base={starts_on:'2026-09-01',branch_id:'b',technician_id:'t',contract_term_months:12,contract_data:{vehicle_type:'لاری',plate_number:'00123',plate_issue:'لاری کابل',sim_number:'000123',transportation_company_id:'co'}}
 const r=buildMinistryReport({start:'2026-09-01',end:'2026-09-01'},{contracts:[{...base,id:'a'},{...base,id:'b',contract_operation:'update'},{...base,id:'old',finance_active:false},{...base,id:'future',starts_on:'2026-09-02'}],branches:[{id:'b',branch_location:'کابل'}],technicians:[{id:'t',full_name:'Tech',phone_number:'00789'}],companies:[{id:'co',name:'Company'}]})
 assert.equal(r.ministry.rows.length,2);assert.equal(r.ministry.rows[0].phone,'00789');assert.equal(r.ministry.rows[0].plate,'00123');assert.equal(r.ministry.rows[0].company,'Company');const total=ministryTotals(r.ministry.rows).find(x=>x.category==='truck');assert.equal(total.new,1);assert.equal(total.renewal,1)
})
test('unknown vehicle types remain in totals and invalid ranges fail',()=>{
 const r=buildMinistryReport({start:'2026-09-01',end:'2026-09-02'},{contracts:[{starts_on:'2026-09-01',contract_data:{vehicle_type:'unknown'}}]});assert.equal(ministryTotals(r.ministry.rows).at(-1).new,1);assert.throws(()=>buildMinistryReport({start:'2026-02-30',end:'2026-03-01'},{}))
})
