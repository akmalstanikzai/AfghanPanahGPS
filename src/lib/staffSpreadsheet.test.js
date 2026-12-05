import test from 'node:test'
import assert from 'node:assert/strict'
import * as XLSX from 'xlsx'
import { staffWorkbook, parseStaffRows } from './staffSpreadsheet.js'
import { staffStatus } from './staffStatus.js'
import { translate } from './i18n.js'
const branches = [{ id:'b',branch_name:'Balkh' }]
const tech = { full_name:'Hussain',father_name:'Ali',phone_number:'0700123456',nid:'001234',branch_id:null,assigned_location:'Kabul',status:'inactive' }
const employee = { full_name:'Ahmad',father_name:'Ali',phone_number:'0700123456',nid:'004321',branch_id:'b',department:'IT',position:'Engineer',joining_date:'2026-09-08',employee_type:'full_time',employment_status:'active',address:'Kabul',emergency_contact:'0700654321',salary:15000 }
for (const language of ['en','fa','ps']) for (const [kind,record] of [['technician',tech],['employee',employee]]) test(`${kind} Excel roundtrip with ${language} headers preserves identifiers and branches`, () => {
  const t=translate(language), workbook=staffWorkbook(kind,[record],branches,t)
  const bytes=XLSX.write(workbook,{type:'buffer',bookType:'xlsx'})
  const loaded=XLSX.read(bytes,{type:'buffer'})
  const [parsed]=parseStaffRows(XLSX.utils.sheet_to_json(loaded.Sheets.Staff,{defval:''}),kind,branches,[],t)
  assert.equal(parsed.phone_number,record.phone_number);assert.equal(parsed.nid,record.nid);assert.equal(parsed.branch_id,record.branch_id)
  if(kind==='employee') { assert.equal(parsed.salary,15000);assert.equal(parsed.joining_date,record.joining_date) }
})
test('imports reject duplicate NIDs, unknown branches, invalid dates and negative salaries',()=>{
 const t=translate('en')
 assert.throws(()=>parseStaffRows([tech],'technician',branches,[tech],t),/Duplicate/)
 assert.throws(()=>parseStaffRows([tech,tech],'technician',branches,[],t),/Duplicate/)
 assert.throws(()=>parseStaffRows([{...tech,branch_id:'Unknown'}],'technician',branches,[],t),/Branch/)
 assert.throws(()=>parseStaffRows([{...employee,joining_date:'2026-02-30'}],'employee',branches,[],t))
 assert.throws(()=>parseStaffRows([{...employee,salary:-1}],'employee',branches,[],t))
})
test('employee status overrides technician availability by matching NID, never name',()=>{
 const technician={...tech,status:'active'}
 assert.equal(staffStatus(technician,[{...tech,employment_status:'inactive'}]),'inactive')
 assert.equal(staffStatus(technician,[{...tech,nid:'۰۰۱۲۳۴',employment_status:'suspended'}]),'suspended')
 assert.equal(staffStatus(technician,[{...tech,nid:'different',employment_status:'suspended'}]),'active')
 assert.equal(staffStatus(technician,[{...tech,employment_status:'active'}]),'active')
})
