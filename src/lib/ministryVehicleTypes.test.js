import test from 'node:test'
import assert from 'node:assert/strict'
import {ministryContractVehicle,ministryTotals,buildMinistryReport} from './ministry.js'
test('plate taxi and private usage is preserved even with a vehicle model',()=>{for(const [type,category] of [['تکسی','taxi'],['شخصی','private']])assert.deepEqual(ministryContractVehicle({plate_issue:type+'-کابل',vehicle_type:'هایس'}),{vehicle:type,category})})
test('vehicle field selects model even with province-only or conflicting general plate type',()=>{for(const [type,vehicle,category] of [['404','ب','bus'],['580-404','ب','bus'],['کاستر','ب','coaster'],['هایس جاپانی','ل','hiace'],['لاری','ل','truck']])for(const plate_issue of ['کابل','ب-کابل','ل-هرات'])assert.deepEqual(ministryContractVehicle({plate_issue,vehicle_type:type}),{vehicle,category})})

test('taxi and private totals appear only when used and split renewals',()=>{assert.equal(ministryTotals([]).length,4);const totals=ministryTotals([{category:'taxi',renewal:false},{category:'taxi',renewal:true},{category:'private',renewal:true}]);assert.deepEqual(totals.find(r=>r.category==='taxi'),{category:'taxi',new:1,renewal:1});assert.deepEqual(totals.find(r=>r.category==='private'),{category:'private',new:0,renewal:1});assert.equal(totals.length,6)})

test('specific plate types retain summary categories when displayed as letters',()=>{
 for(const [type,vehicle,category] of [['هایس','ل','hiace'],['580-404','ب','bus'],['۵۸۰-۴۰۴','ب','bus'],['کاستر','ب','coaster']]){
  const row=ministryContractVehicle({plate_issue:'ب کابل',vehicle_type:type})
  assert.deepEqual(row,{vehicle,category});assert.equal(ministryTotals([{...row,renewal:true}]).find(r=>r.category===category).renewal,1)
 }
 assert.deepEqual(ministryContractVehicle({plate_issue:'ب کاستر کابل'}),{vehicle:'ب',category:'coaster'})
})

test('ordinary buses never inflate 580-404 totals; explicit models stay separate',()=>{
 const rows=['بس-کابل','ب کابل','580-404 کابل','کاستر کابل','هایس کابل'].map(plate_issue=>ministryContractVehicle({plate_issue}));
 const totals=ministryTotals(rows);
 assert.equal(totals.find(r=>r.category==='bus').new,1);
 assert.ok(!totals.some(r=>r.category==='regularBus'));
 assert.equal(totals.find(r=>r.category==='other').new,2);
 assert.equal(totals.find(r=>r.category==='coaster').new,1);
 assert.equal(totals.find(r=>r.category==='hiace').new,1);
 assert.equal(totals.reduce((n,r)=>n+r.new+r.renewal,0),5);
 assert.equal(ministryTotals([rows[0]]).find(r=>r.category==='bus').new,0);
})
test('client private plate text reaches optional totals and respects report filters',()=>{
 const contracts=['شخصی-کابل','شخصي-کابل','شخصی؛کابل','کابل\u200cشخصی','شخصی\u200f-کابل'].map((plate_issue,i)=>({starts_on:'2026-09-01',contract_number:'AP'+i,contract_operation:i===0?'update':'installation',contract_data:{plate_issue}}));
 const report=buildMinistryReport({start:'2026-09-01',end:'2026-09-30'},{contracts});
 assert.ok(report.ministry.rows.every(r=>r.vehicle==='شخصی'&&r.category==='private'&&r.plateIssue==='کابل'));
 assert.deepEqual(ministryTotals(report.ministry.rows).find(r=>r.category==='private'),{category:'private',new:4,renewal:1});
 assert.ok(!ministryTotals(report.ministry.rows).some(r=>r.category==='taxi'));
 const empty=buildMinistryReport({start:'2026-08-01',end:'2026-08-30'},{contracts});
 assert.ok(!ministryTotals(empty.ministry.rows).some(r=>r.category==='private'));
})

test('legacy ordinary bus rows retain totals without a separate bus summary',()=>{const totals=ministryTotals([{category:'regularBus',renewal:true}]);assert.ok(!totals.some(r=>r.category==='regularBus'));assert.equal(totals.find(r=>r.category==='other').renewal,1)})
