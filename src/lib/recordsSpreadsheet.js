import { expenseOwnerOptions } from './expenseOwners.js'
import * as XLSX from 'xlsx'
import { translate } from './i18n.js'
import { defaultExpenseCategory, expenseCategories } from './expenseCategories.js'
const columns = {
 branch: [['branch_name','branchName','Branch name'],['branch_location','branchLocation','Branch location'],['agent_name','agentName','Agent name'],['agent_phone_number','agentPhone','Agent phone number'],['install_one_year_amount','install12','1-year installation (AFN)'],['install_six_month_amount','install6','6-month installation (AFN)'],['update_one_year_amount','update12','1-year update (AFN)'],['update_six_month_amount','update6','6-month update (AFN)']],
 expense: [['reason','reason','Reason'],['category','expenseCategory','Expense category'],['responsibility_type','responsibleFor','Responsible for'],['expense_date','date','Date'],['amount','amount','Amount']]
}
const str = value => String(value ?? '').trim()
const normalize = value => str(value).toLowerCase().replace(/[\s_]+/g,'')
const label = (column,t) => (t[column[1]] || column[2])+(column[0].endsWith('_amount')?' (AFN)':'')
export function recordsWorkbook(kind,records,branches,technicians,t,template=false,employees=[]) {
 const data=[columns[kind].map(column=>label(column,t))]
 if(!template) for(const record of records) data.push(columns[kind].map(([key])=>key==='responsibility_type' ? expenseOwnerOptions(branches,technicians,employees,t).find(option=>option.value===(record.responsibility_type==='admin'?'admin':record.responsibility_type+':'+record[record.responsibility_type+'_id']))?.label || '' : key==='branch_id' ? branches.find(item=>item.id===record.branch_id)?.branch_name || record.branch_id || '' : key==='technician_id' ? technicians.find(item=>item.id===record.technician_id)?.full_name || record.technician_id || '' : record[key] ?? ''))
 const sheet=XLSX.utils.aoa_to_sheet(data);sheet['!cols']=columns[kind].map(()=>({wch:25}))
 const workbook=XLSX.utils.book_new();XLSX.utils.book_append_sheet(workbook,sheet,kind==='branch'?'Branches':'Expenses');return workbook
}
export function parseRecordRows(rows,kind,branches,technicians,existing,t,employees=[]) {
 const locales=['en','fa','ps'].map(translate),aliases=new Map()
 columns[kind].forEach(column=>[column[0],column[2],...locales.map(locale=>label(column,locale))].forEach(name=>aliases.set(normalize(name),column[0])))
 if(kind==='expense') for(const column of [['branch_id','branch','Branch'],['technician_id','technician','Technician'],['employee_id','employee','Employee']]) [column[0],column[2],...locales.map(locale=>label(column,locale))].forEach(name=>aliases.set(normalize(name),column[0]))
 const seen=new Set(existing.map(row=>normalize(row.branch_name)))
 return rows.map((row,index)=>({row,index})).filter(({row})=>Object.values(row).some(value=>str(value))).map(({row,index})=>{
  const data={};for(const [header,value] of Object.entries(row)){const key=aliases.get(normalize(header));if(key)data[key]=str(value)}
  const fail=message=>{throw new Error(`${t.excelRow || 'Row'} ${index+2}: ${message}`)}
  if(kind==='branch') {
   for(const column of columns.branch) if(!data[column[0]])fail(`${label(column,t)} — ${t.required || 'Required'}`)
   if(seen.has(normalize(data.branch_name)))fail(t.duplicateBranch)
   seen.add(normalize(data.branch_name))
   for(const key of Object.keys(data).filter(key=>key.endsWith('_amount'))){data[key]=Number(data[key]);if(!Number.isFinite(data[key])||data[key]<0)fail(t.invalidCommissionAmount)}
  } else {
   if(!data.reason)fail(t.reason)
   data.category=data.category || defaultExpenseCategory
   if(!expenseCategories.includes(data.category))fail(t.expenseCategory || 'Expense category')
   const types=[['admin','administration'],['branch','branch'],['technician','technician'],['employee','employee']]
   const selectedOptions = locales.flatMap(locale=>expenseOwnerOptions(branches,technicians,employees,locale)).filter(option=>normalize(option.label)===normalize(data.responsibility_type))
   if(new Set(selectedOptions.map(option=>option.value)).size>1)fail(t.invalidExpenseOwner)
   const selected = selectedOptions[0]
   if(selected){ data.responsibility_type=selected.type;if(selected.id)data[selected.type+'_id']=selected.id }
   const responsible=str(data.responsibility_type), separator=responsible.indexOf(':')
   const category=separator>=0?responsible.slice(0,separator):responsible
   const named=separator>=0?responsible.slice(separator+1).trim():''
   data.responsibility_type=types.find(([type,key])=>normalize(category)===type||locales.some(locale=>normalize(locale[key])===normalize(category)))?.[0]
   if(data.responsibility_type==='branch'&&named)data.branch_id=named
   if(data.responsibility_type==='technician'&&named)data.technician_id=named
   if(data.responsibility_type==='employee'&&named)data.employee_id=named
   if(!data.responsibility_type) {
    const matches=[...branches.filter(item=>normalize(item.branch_name)===normalize(responsible)).map(item=>({type:'branch',id:item.id})),...technicians.filter(item=>normalize(item.full_name)===normalize(responsible)).map(item=>({type:'technician',id:item.id})),...employees.filter(item=>normalize(item.full_name)===normalize(responsible)).map(item=>({type:'employee',id:item.id}))]
    if(matches.length!==1)fail(t.invalidExpenseOwner)
    data.responsibility_type=matches[0].type;data[matches[0].type+'_id']=matches[0].id
   }
   const resolve=(items,key,value)=>{const matches=items.filter(item=>normalize(item[key])===normalize(value)||item.id===value);if(!value||matches.length!==1)fail(t.invalidExpenseOwner);return matches[0].id}
   if(data.responsibility_type==='branch'){if(data.technician_id||data.employee_id)fail(t.invalidExpenseOwner);data.branch_id=resolve(branches,'branch_name',data.branch_id);data.technician_id=null}
   else if(data.responsibility_type==='technician'){if(data.branch_id||data.employee_id)fail(t.invalidExpenseOwner);data.technician_id=resolve(technicians,'full_name',data.technician_id);data.branch_id=null}
   else if(data.responsibility_type==='employee'){if(data.branch_id||data.technician_id)fail(t.invalidExpenseOwner);data.employee_id=resolve(employees,'full_name',data.employee_id);data.branch_id=null;data.technician_id=null}
   else {if(data.branch_id||data.technician_id||data.employee_id)fail(t.invalidExpenseOwner);data.branch_id=null;data.technician_id=null}
   if(data.responsibility_type !== 'employee') delete data.employee_id
   if(!data.amount)fail(t.amount)
   data.amount=Number(data.amount.replace(/,/g,''));if(!Number.isFinite(data.amount)||data.amount<=0)fail(t.amount)
   if(/^\d+(\.\d+)?$/.test(data.expense_date||'')){const d=XLSX.SSF.parse_date_code(Number(data.expense_date));data.expense_date=d?`${d.y}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`:''}
   if(!/^\d{4}-\d{2}-\d{2}$/.test(data.expense_date||'')||Number.isNaN(Date.parse(data.expense_date))||new Date(data.expense_date).toISOString().slice(0,10)!==data.expense_date)fail(t.date)
  }
  return data
 })
}
