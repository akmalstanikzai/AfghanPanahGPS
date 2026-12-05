import test from 'node:test'
import assert from 'node:assert/strict'
import * as XLSX from 'xlsx'
import { recordsWorkbook, parseRecordRows } from './recordsSpreadsheet.js'
import { translate } from './i18n.js'
const branches=[{id:'b',branch_name:'Balkh'}], technicians=[{id:'t',full_name:'Hussain'}]
const branch={branch_name:'Kabul',branch_location:'Kabul',agent_name:'Ahmad',agent_phone_number:'0700123456',install_one_year_amount:1200,install_six_month_amount:0,update_one_year_amount:15,update_six_month_amount:10}
const expenses=['admin','branch','technician'].map(type=>({reason:'Office cost',category:'Office Supplies',responsibility_type:type,branch_id:type==='branch'?'b':null,technician_id:type==='technician'?'t':null,expense_date:'2026-09-08',amount:1250.50}))
for(const language of ['en','fa','ps'])for(const kind of ['branch','expense'])test(`${kind} Excel roundtrip in ${language}`,()=>{
 const t=translate(language),records=kind==='branch'?[branch]:expenses
 const wb=recordsWorkbook(kind,records,branches,technicians,t),loaded=XLSX.read(XLSX.write(wb,{type:'buffer',bookType:'xlsx'}),{type:'buffer'})
 const parsed=parseRecordRows(XLSX.utils.sheet_to_json(loaded.Sheets[loaded.SheetNames[0]],{defval:''}),kind,branches,technicians,[],t)
 assert.deepEqual(parsed,records)
})
test('invalid amounts, duplicate branch names and invalid expenses are rejected',()=>{
 const t=translate('en')
 assert.throws(()=>parseRecordRows([{...branch,install_one_year_amount:-1}],'branch',branches,technicians,[],t),/non-negative/)
 assert.throws(()=>parseRecordRows([branch,branch],'branch',branches,technicians,[],t),/already exists/)
 assert.throws(()=>parseRecordRows([{...expenses[1],branch_id:'missing'}],'expense',branches,technicians,[],t))
 assert.throws(()=>parseRecordRows([{...expenses[0],amount:0}],'expense',branches,technicians,[],t))
 assert.throws(()=>parseRecordRows([{...expenses[0],expense_date:'2026-02-30'}],'expense',branches,technicians,[],t))
 assert.throws(()=>parseRecordRows([{...expenses[0],branch_id:'b'}],'expense',branches,technicians,[],t))
})

test('expense template includes category and old files default to miscellaneous',()=>{
 const t=translate('en'),wb=recordsWorkbook('expense',[],branches,technicians,t,true)
 assert.deepEqual(XLSX.utils.sheet_to_json(wb.Sheets.Expenses,{header:1})[0],['Reason','Expense category','Responsible for','Date','Amount'])
 const [row]=parseRecordRows([{Reason:'Office rent','Responsible for':'Administration',Date:'2026-09-08',Amount:500}],'expense',branches,technicians,[],t)
 assert.equal(row.category,'Miscellaneous Expenses');assert.equal(row.responsibility_type,'admin');assert.equal(row.branch_id,null);assert.equal(row.technician_id,null)
 const [branchRow]=parseRecordRows([{Reason:'Transport','Responsible for':'Balkh',Date:'2026-09-08',Amount:200}],'expense',branches,technicians,[],t)
 assert.equal(branchRow.branch_id,'b')
})

test('employee responsibility imports and exports with category',()=>{
 const t=translate('en'),employees=[{id:'e',full_name:'Ahmad',employee_code:'EMP001'}]
 const record={reason:'Travel',category:'Travel & Accommodation',responsibility_type:'employee',employee_id:'e',branch_id:null,technician_id:null,expense_date:'2026-09-08',amount:200}
 const wb=recordsWorkbook('expense',[record],branches,technicians,t,false,employees)
 const rows=XLSX.utils.sheet_to_json(wb.Sheets.Expenses)
 assert.deepEqual(parseRecordRows(rows,'expense',branches,technicians,[],t,employees),[record])
})
test('Excel responsible dropdown includes main office, branches, technicians, and employees',async()=>{
 const {expenseWorkbookBuffer}=await import('./expenseExcel.js')
 const {default:ExcelJS}=await import('exceljs')
 const wb=new ExcelJS.Workbook()
 await wb.xlsx.load(await expenseWorkbookBuffer([],branches,technicians,[{id:'e',full_name:'Ahmad'}],translate('en'),true))
 assert.equal(wb.getWorksheet('Expenses').getRow(1).cellCount,5)
 assert.equal(wb.getWorksheet('Expenses').getCell('B2').dataValidation.type,'list')
 assert.deepEqual(wb.getWorksheet('Expenses').getCell('B2').dataValidation.formulae,['ExpenseCategories'])
 assert.deepEqual(wb.getWorksheet('Expenses').getCell('C2').dataValidation.formulae,['ExpenseOwners'])
 const values=[];wb.getWorksheet('Choices').eachRow(row=>{if(row.getCell(1).value)values.push(row.getCell(1).value)})
 assert.deepEqual(values,['Main office','Branch: Balkh','Technician: Hussain','Employee: Ahmad'])
})
