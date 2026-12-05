import {branchCommission} from './branchCommission.js'
import { buildMinistryReport } from './ministry.js'
import { financeBalances } from '../features/finance/financeLedger.js'
import { moneyCents, netAmount } from './contractFinance.js'
import { defaultExpenseCategory, validExpenseCategories } from './expenseCategories.js'
export const reportKinds=['today','installations','ministry','salary','inventory','branch','company','expenses','income']
export const localToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kabul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
export const validReportDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d || '')&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
const sum=(rows,key)=>Math.round(rows.reduce((n,r)=>n+Number(r[key] || 0),0)*100)/100
const dateOf=c=>String(c.starts_on || c.contract_data?.starts_on || '').slice(0,10)
const isInstall=c=>c.finance_active!==false && c.contract_operation!=='update' && !['renewal','extension'].includes(c.contract_data?.contract_type) && c.contract_data?.history_action!=='renewal'
const months=c=>{
 const selected=Number(String(c.contract_data?.service_months??'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
 if(Number.isInteger(selected)&&selected>0)return selected
 const stored=Number(c.contract_term_months)
 if(Number.isInteger(stored)&&stored>0)return stored
 if(!c.starts_on||!c.expires_on)return 0
 const start=new Date(c.starts_on),end=new Date(c.expires_on)
 if(!Number.isFinite(+start)||!Number.isFinite(+end)||end<=start)return 0
 return (end.getUTCFullYear()-start.getUTCFullYear())*12+end.getUTCMonth()-start.getUTCMonth()
}
export function buildReport(kind,filters,data) {
 if(kind==='ministry')return buildMinistryReport(filters,data)
 if(!reportKinds.includes(kind))throw new Error('invalid')
 const f={...filters};if(kind==='today'){f.start=localToday();f.end=f.start;f.allTime=false}
 if(!f.allTime&&(!validReportDate(f.start)||!validReportDate(f.end)||f.start>f.end))throw new Error('invalid')
 if(kind==='salary'&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(f.month || ''))throw new Error('invalid')
 if(kind==='expenses'&&!validExpenseCategories(f.expenseCategories || []))throw new Error('invalid')
 const within=d=>!!d&&(f.allTime || (d>=f.start&&d<=f.end))
 const {contracts=[],branches=[],technicians=[],employees=[],companies=[],accounts=[],finance=[],expenses=[],stock=[],bd=[],bs=[],td=[],ts=[],sales=[]}=data
 const branchName=id=>id?branches.find(b=>b.id===id)?.branch_name || '—':'@mainOffice'
 const techName=id=>technicians.find(t=>t.id===id)?.full_name || '—'
 const companyId=c=>c.transportation_company_id || c.contract_data?.transportation_company_id
 const active=contracts.filter(c=>c.finance_active!==false)
 const officeAmount=c=>{
  const branch=branches.find(b=>b.id===c.branch_id)
  const commission=branch?branchCommission(branch,c):0
  return Math.max(moneyCents(netAmount(c))-moneyCents(commission),0)/100
 }
 let installed=contracts.filter(isInstall).filter(c=>within(dateOf(c)))
 if(f.branchId)installed=installed.filter(c=>(c.branch_id || 'main')===f.branchId)
 if(f.term)installed=installed.filter(c=>months(c)===Number(f.term))
 if(kind==='company'){if(!companies.some(c=>c.id===f.companyId))throw new Error('invalid');installed=installed.filter(c=>companyId(c)===f.companyId)}
 if(kind==='branch'&&!branches.some(b=>b.id===f.branchId))throw new Error('invalid')
 const contractRows=items=>items.map(c=>({date:dateOf(c),contract:c.contract_number,plate:c.contract_data?.plate_number || '—',branchName:branchName(c.branch_id),technician:techName(c.technician_id),term:months(c),imei:c.contract_data?.imei || '',sim:c.contract_data?.sim_number || '',companyName:companies.find(x=>x.id===companyId(c))?.name || c.contract_data?.company_name || '',amountAfterCommission:officeAmount(c),discountAmount:Number(c.discount_amount || 0)})).sort((a,b)=>a.date.localeCompare(b.date))
 const installRows=contractRows(installed)
 const report={kind,filters:f,generatedAt:new Date().toISOString(),summary:[],notes:[],sections:[]}
 const section=(title,columns,rows)=>report.sections.push({title,columns,rows})
 if(['today','installations','ministry','company','branch'].includes(kind)){
 report.summary.push(['count',installed.length],['year',installed.filter(c=>months(c)===12).length],['halfYear',installed.filter(c=>months(c)===6).length]);report.notes.push(['today','branch','installations'].includes(kind)?'branchContractsNote':'installationNote')
 if(kind==='company')report.summary.push(['companyName',companies.find(c=>c.id===f.companyId).name])
 if(f.branchId)report.summary.push(['branchName',branchName(f.branchId==='main'?null:f.branchId)])
 const groups=new Map();for(const row of installRows){const group=groups.get(row.branchName)||{branchName:row.branchName,count:0,year:0,halfYear:0};group.count++;if(row.term===12)group.year++;if(row.term===6)group.halfYear++;groups.set(row.branchName,group)}
 section('byBranch',['branchName','count','year','halfYear'],[...groups.values()]);section('details',['date','contract','plate','branchName','technician','term','imei','sim','companyName','amountAfterCommission','discountAmount'],installRows)
 if(['today','branch','installations'].includes(kind)){
 const renewed=active.filter(c=>!isInstall(c)&&within(dateOf(c))&&(!f.branchId||(c.branch_id||'main')===f.branchId)&&(!f.term||months(c)===Number(f.term)))
 const renewalRows=contractRows(renewed)
 report.summary.push(['renewals',renewed.length],['renewalYear',renewed.filter(c=>months(c)===12).length],['renewalHalfYear',renewed.filter(c=>months(c)===6).length])
 if(kind==='branch')report.summary.push(['branchContractTotal',sum([...installRows,...renewalRows],'amountAfterCommission')])
 if(['today','installations'].includes(kind)){
 const renewalGroups=new Map()
 for(const row of renewalRows){const group=renewalGroups.get(row.branchName)||{branchName:row.branchName,renewals:0,renewalYear:0,renewalHalfYear:0};group.renewals++;if(row.term===12)group.renewalYear++;if(row.term===6)group.renewalHalfYear++;renewalGroups.set(row.branchName,group)}
 section('renewalsByBranch',['branchName','renewals','renewalYear','renewalHalfYear'],[...renewalGroups.values()])
 }
 section('renewalDetails',kind==='branch'?['date','contract','plate','branchName','technician','term','imei','sim','companyName']:['date','contract','plate','branchName','technician','term','imei','sim','companyName','amountAfterCommission','discountAmount'],renewalRows)
 }
 if(kind==='ministry')report.notes.push('ministryNote')
 }
 if(kind==='salary'){
 const employee=employees.find(e=>e.id===f.employeeId);if(!employee)throw new Error('invalid')
 const payments=finance.filter(r=>r.record_type==='salary'&&r.employee_id===employee.id).sort((a,b)=>a.record_date.localeCompare(b.record_date));const paid=sum(payments.filter(r=>r.record_date.startsWith(f.month)),'amount')
 report.summary=[['employee',employee.full_name],['month',f.month],['monthlySalary',Number(employee.salary || 0)],['paid',paid],['remaining',Math.max(Number(employee.salary || 0)-paid,0)],['totalPaid',sum(payments,'amount')]];report.notes.push('salaryNote');section('payments',['date','amount'],payments.map(r=>({date:r.record_date,amount:r.amount})))
 }
 if(kind==='inventory'){
 const rows=[]
 for(const r of stock)if(within(r.received_on))rows.push({date:r.received_on,kind:'@'+(r.kind==='device'?'device':'simCard'),movement:'@stockIn',model:r.device_model,brand:r.device_brand,imei:r.device_imei,provider:r.sim_provider_name,sim:r.sim_number,quantity:r.quantity,responsible:'@mainOffice'})
 for(const [list,itemKind,owner] of [[bd,'device','branch'],[bs,'simCard','branch'],[td,'device','technician'],[ts,'simCard','technician']])for(const r of list)if(within(r.assigned_on))rows.push({date:r.assigned_on,kind:'@'+itemKind,movement:'@assigned',model:r.device_model,imei:r.device_imei,provider:r.sim_provider_name,sim:r.sim_number,quantity:r.quantity,responsible:owner==='branch'?branchName(r.branch_id):techName(r.technician_id),branchName:owner==='branch'?branchName(r.branch_id):'',technician:owner==='technician'?techName(r.technician_id):''})
 for(const r of sales)if(within(r.sale_date))rows.push({date:r.sale_date,kind:'@device',movement:'@sold',model:r.product_name,imei:r.device_imei,quantity:r.quantity,responsible:r.customer_name})
 report.summary=[['devicesAdded',sum(rows.filter(r=>r.kind==='@device'&&r.movement==='@stockIn'),'quantity')],['simsAdded',sum(rows.filter(r=>r.kind==='@simCard'&&r.movement==='@stockIn'),'quantity')],['devicesAssigned',sum(rows.filter(r=>r.kind==='@device'&&r.movement==='@assigned'),'quantity')],['simsAssigned',sum(rows.filter(r=>r.kind==='@simCard'&&r.movement==='@assigned'),'quantity')]]
 section('details',['date','kind','movement','model','brand','imei','provider','sim','quantity','responsible','branchName','technician'],rows.sort((a,b)=>a.date.localeCompare(b.date)))
 }
 if(kind==='branch'&&f.mode==='finance'){
 const branch=branches.find(b=>b.id===f.branchId),end=f.allTime?'9999-12-31':f.end
 const through=active.filter(c=>dateOf(c)<=end),records=finance.filter(r=>r.record_date<=end)
 const group=financeBalances(through,records,branches,technicians).find(g=>g.ownerType==='branch'&&g.ownerId===branch.id)
 const branchContracts=active.filter(c=>c.branch_id===branch.id&&within(dateOf(c)))
 const receipts=finance.filter(r=>r.record_type==='collection'&&r.recipient_type!=='company'&&within(r.record_date)&& (contracts.find(c=>c.id===r.contract_id)?.branch_id || r.branch_id)===branch.id && contracts.find(c=>c.id===r.contract_id)?.payment_responsibility!=='company')
 const commission=branchContracts.reduce((n,c)=>{const allocation=finance.filter(r=>r.record_type==='contract_allocation'&&r.contract_id===c.id);if(allocation.length)return n+sum(allocation,'branch_share');return n+branchCommission(branch,c)},0)
 report.summary.push(['received',sum(receipts,'amount')],['commission',Math.round(commission*100)/100],['closing',group?.remaining || 0]);report.notes.push('commissionNote','periodNote');section('payments',['date','contract','amount'],receipts.map(r=>({date:r.record_date,contract:contracts.find(c=>c.id===r.contract_id)?.contract_number || '',amount:r.amount})))
 }
 if(kind==='expenses'){
 const selected=f.expenseCategories || []
 const rows=expenses.filter(r=>within(r.expense_date)&&(!selected.length||selected.includes(r.category || defaultExpenseCategory))).map(r=>({date:r.expense_date,category:r.category || defaultExpenseCategory,reason:r.reason,responsible:r.branch_id?branchName(r.branch_id):r.technician_id?techName(r.technician_id):r.employee_id?employees.find(e=>e.id===r.employee_id)?.full_name || '—':'@mainOffice',amount:Number(r.amount)})).sort((a,b)=>a.date.localeCompare(b.date));report.summary=[['total',sum(rows,'amount')]];section('details',['date','category','reason','responsible','amount'],rows)
 }
 if(kind==='income'){
 const contractById=new Map(contracts.map(c=>[c.id,c]))
 const accountById=new Map(accounts.map(a=>[a.id,a.account_name]))
 const rows=finance.filter(r=>['collection','income'].includes(r.record_type)&&within(r.record_date)).map(r=>{
  const contract=contractById.get(r.contract_id)
  const source=r.record_type==='income'?'@otherIncomeSource':contract?'@contractPayment':r.branch_id?'@branchIncome':r.technician_id?'@technicianIncome':'@contractPayment'
  const sourceDetail=contract?contract.contract_number:r.note || (r.branch_id?branchName(r.branch_id):r.technician_id?techName(r.technician_id):'—')
  return {date:r.record_date,source,sourceDetail,plate:contract?.contract_data?.plate_number || '',accountName:accountById.get(r.account_id) || '@unassignedAccount',amount:Number(r.amount)}
 }).sort((a,b)=>a.date.localeCompare(b.date)||a.sourceDetail.localeCompare(b.sourceDetail))
 const byAccount=new Map()
 for(const row of rows){const group=byAccount.get(row.accountName)||{accountName:row.accountName,receiptCount:0,amount:0};group.receiptCount+=1;group.amount=Math.round((group.amount+row.amount)*100)/100;byAccount.set(row.accountName,group)}
 const firstPaymentByContract=new Map()
 for(const r of finance)if(r.record_type==='collection'&&r.contract_id&&r.record_date){
  const first=firstPaymentByContract.get(r.contract_id)
  if(!first||r.record_date<first)firstPaymentByContract.set(r.contract_id,r.record_date)
 }
 const paidContractIds=new Set([...firstPaymentByContract].filter(([,date])=>within(date)).map(([id])=>id))
 const contractIncomeRows=contracts.filter(c=>paidContractIds.has(c.id)&&c.finance_active!==false).map(c=>{
  return {date:firstPaymentByContract.get(c.id),contract:c.contract_number,plate:c.contract_data?.plate_number || '',branchName:c.branch_id?branchName(c.branch_id):'@mainOffice',amountAfterCommission:officeAmount(c),amountReceived:sum(finance.filter(r=>r.record_type==='collection'&&r.contract_id===c.id&&within(r.record_date)),'amount')}
 }).sort((a,b)=>String(a.contract).localeCompare(String(b.contract)))
 const contractIncome=sum(contractIncomeRows,'amountAfterCommission')
 const otherIncome=sum(rows.filter(r=>r.source==='@otherIncomeSource'),'amount')
 report.summary=[['totalIncome',Math.round((contractIncome+otherIncome)*100)/100],['contractIncome',contractIncome],['otherIncome',otherIncome],['actualReceived',sum(rows,'amount')]]
 report.notes.push('incomeNote')
 section('byAccount',['accountName','receiptCount','amount'],[...byAccount.values()])
 section('contractIncomeDetails',['date','contract','plate','branchName','amountAfterCommission','amountReceived'],contractIncomeRows)
 section('details',['date','source','sourceDetail','plate','accountName','amount'],rows)
 }
 return report
}
