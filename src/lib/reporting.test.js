import test from 'node:test'
import assert from 'node:assert/strict'
import {buildReport,localToday} from './reporting.js'
const filters={allTime:false,start:'2026-09-05',end:'2026-09-10',month:'2026-09'}
const contract=(id,date,extra={})=>({id,starts_on:date,contract_number:id,contract_term_months:12,branch_id:'b',contract_operation:'installation',contract_data:{contract_type:'new',total_amount_number:'5400',plate_number:'P-'+id},...extra})
const base={branches:[{id:'b',branch_name:'Kabul',install_one_year_percentage:10}],technicians:[],contracts:[contract('a','2026-09-05'),contract('z','2026-09-10',{contract_term_months:6}),contract('outside','2026-09-11'),contract('renew','2026-09-06',{contract_operation:'update'}),contract('old','2026-09-06',{finance_active:false})]}
const metric=(report,key)=>report.summary.find(r=>r[0]===key)?.[1]
test('inclusive installation ranges, terms, branches and renewal exclusion',()=>{const r=buildReport('installations',filters,base);assert.equal(metric(r,'count'),2);assert.equal(metric(r,'year'),1);assert.equal(metric(r,'halfYear'),1);assert.equal(r.sections[0].rows[0].count,2);assert.equal(metric(buildReport('installations',{...filters,term:'6'},base),'count'),1);assert.equal(metric(buildReport('installations',{...filters,branchId:'main'},base),'count'),0)})
test('total installation report lists extensions separately across branches with the same filters',()=>{
 const branches=[{id:'b',branch_name:'Kabul',update_six_month_amount:100},{id:'farah',branch_name:'Farah',update_one_year_amount:200}]
 const contracts=[
  contract('install','2026-09-05'),
  contract('kabulRenew','2026-09-06',{contract_operation:'update',contract_term_months:6,discount_amount:50}),
  contract('farahRenew','2026-09-07',{branch_id:'farah',contract_data:{contract_type:'extension',total_amount_number:'5400',plate_number:'F-1'}}),
  contract('mainRenew','2026-09-08',{branch_id:null,contract_operation:'update',contract_term_months:6}),
  contract('oldRenew','2026-09-08',{contract_operation:'update',finance_active:false}),
  contract('outsideRenew','2026-09-11',{contract_operation:'update'})
 ]
 const data={branches,contracts}
 const report=buildReport('installations',filters,data)
 assert.equal(metric(report,'count'),1);assert.equal(metric(report,'renewals'),3);assert.equal(metric(report,'renewalYear'),1);assert.equal(metric(report,'renewalHalfYear'),2)
 assert.deepEqual(report.sections.find(s=>s.title==='renewalDetails').rows.map(r=>[r.contract,r.amountAfterCommission,r.discountAmount]),[['kabulRenew',5250,50],['farahRenew',5200,0],['mainRenew',5400,0]])
 assert.deepEqual(report.sections.find(s=>s.title==='renewalsByBranch').rows.map(r=>[r.branchName,r.renewals]),[['Kabul',1],['Farah',1],['@mainOffice',1]])
 assert.ok(report.notes.includes('branchContractsNote'))
 assert.equal(metric(buildReport('installations',{...filters,branchId:'b'},data),'renewals'),1)
 assert.equal(metric(buildReport('installations',{...filters,branchId:'main'},data),'renewals'),1)
 assert.equal(metric(buildReport('installations',{...filters,term:'6'},data),'renewals'),2)
 assert.equal(metric(buildReport('installations',{...filters,start:'2026-09-07',end:'2026-09-07'},data),'renewals'),1)
})

test('installation details show the amount after discount and branch commission for its plate',()=>{
 const discounted=contract('discounted','2026-09-07',{discount_amount:250,contract_data:{total_amount_number:'5,400',plate_number:'83578'}})
 const report=buildReport('installations',filters,{...base,branches:[{id:'b',branch_name:'Kabul',install_one_year_amount:200}],contracts:[discounted]})
 const row=report.sections.find(section=>section.title==='details').rows[0]
 assert.equal(row.plate,'83578');assert.equal(row.amountAfterCommission,4950);assert.equal(row.discountAmount,250)
 assert.deepEqual(report.sections.find(section=>section.title==='details').columns.slice(-2),['amountAfterCommission','discountAmount'])
})
test('installation amount uses each branch commission and leaves main-office contracts undiscounted by a branch',()=>{
 const contracts=[contract('kabul','2026-09-06'),contract('farah','2026-09-06',{branch_id:'farah',contract_term_months:6}),contract('main','2026-09-06',{branch_id:null})]
 const branches=[{id:'b',branch_name:'Kabul',install_one_year_amount:200},{id:'farah',branch_name:'Farah',install_six_month_amount:350}]
 const rows=buildReport('installations',filters,{contracts,branches}).sections.find(s=>s.title==='details').rows
 assert.deepEqual(Object.fromEntries(rows.map(r=>[r.contract,r.amountAfterCommission])),{kabul:5200,farah:5050,main:5400})
})
test('income report counts each paid branch contract once after its own commission and keeps actual account receipts',()=>{
 const finance=[
  {record_type:'collection',contract_id:'a',account_id:'cash',record_date:'2026-09-05',amount:1000},
  {record_type:'collection',contract_id:'a',account_id:'bank',record_date:'2026-09-07',amount:500},
  {record_type:'income',note:'Service fee',account_id:'bank',record_date:'2026-09-06',amount:250.25},
  {record_type:'salary',account_id:'cash',record_date:'2026-09-06',amount:900},
  {record_type:'collection',contract_id:'a',account_id:'cash',record_date:'2026-09-11',amount:100}
 ]
 const report=buildReport('income',filters,{...base,finance,branches:[{...base.branches[0],install_one_year_amount:200}],accounts:[{id:'cash',account_name:'Cash on Hand'},{id:'bank',account_name:'Main Bank'}]})
 assert.equal(metric(report,'totalIncome'),5450.25);assert.equal(metric(report,'contractIncome'),5200);assert.equal(metric(report,'otherIncome'),250.25);assert.equal(metric(report,'actualReceived'),1750.25)
 assert.deepEqual(report.sections[0].rows.map(row=>[row.accountName,row.amount]),[['Cash on Hand',1000],['Main Bank',750.25]])
 assert.deepEqual(report.sections[1].rows.map(row=>[row.contract,row.amountAfterCommission,row.amountReceived]),[['a',5200,1500]])
 assert.deepEqual(report.sections[2].rows.map(row=>[row.source,row.sourceDetail,row.accountName]),[['@contractPayment','a','Cash on Hand'],['@otherIncomeSource','Service fee','Main Bank'],['@contractPayment','a','Main Bank']])
})
test('income report excludes unpaid contracts and applies each branch and term commission',()=>{
 const contracts=[contract('a','2026-09-05'),contract('b','2026-09-05',{branch_id:'other',contract_term_months:6}),contract('unpaid','2026-09-05')]
 const branches=[{id:'b',branch_name:'Kabul',install_one_year_amount:200},{id:'other',branch_name:'Farah',install_six_month_amount:350}]
 const finance=[{record_type:'collection',contract_id:'a',record_date:'2026-09-06',amount:100},{record_type:'collection',contract_id:'b',record_date:'2026-09-07',amount:200}]
 const report=buildReport('income',filters,{contracts,branches,finance})
 assert.equal(metric(report,'contractIncome'),10250)
 assert.deepEqual(report.sections[1].rows.map(r=>[r.contract,r.amountAfterCommission]),[['a',5200],['b',5050]])
})
test('company-paid contract with an assigned branch subtracts its commission in income and installation reports',()=>{
 const c=contract('company','2026-09-06',{payment_responsibility:'company',discount_amount:100})
 const data={contracts:[c],branches:[{id:'b',branch_name:'Kabul',install_one_year_amount:200}],finance:[{record_type:'collection',contract_id:c.id,record_date:'2026-09-07',amount:1000}]}
 const income=buildReport('income',filters,data)
 const installations=buildReport('installations',filters,data)
 assert.equal(income.sections.find(s=>s.title==='contractIncomeDetails').rows[0].amountAfterCommission,5100)
 assert.equal(metric(income,'contractIncome'),5100)
 assert.equal(income.sections.find(s=>s.title==='details').rows[0].amount,1000)
 assert.equal(installations.sections.find(s=>s.title==='details').rows[0].amountAfterCommission,5100)
})
test('paid contract value is counted only in the period of its first payment',()=>{
 const finance=[{record_type:'collection',contract_id:'a',record_date:'2026-08-31',amount:100},{record_type:'collection',contract_id:'a',record_date:'2026-09-06',amount:200}]
 const report=buildReport('income',filters,{...base,finance})
 assert.equal(metric(report,'contractIncome'),0)
 assert.equal(metric(report,'actualReceived'),200)
 assert.equal(report.sections[1].rows.length,0)
})
test('today uses Kabul calendar date',()=>{const r=buildReport('today',filters,{...base,contracts:[contract('today',localToday())]});assert.equal(metric(r,'count'),1);assert.equal(r.filters.start,localToday())})
test('today report includes extensions with the same details and filters as total installations',()=>{
 const today=localToday()
 const branches=[{id:'b',branch_name:'Kabul',update_six_month_amount:100},{id:'farah',branch_name:'Farah',update_one_year_amount:200}]
 const contracts=[
  contract('new',today),
  contract('renew',today,{contract_operation:'update',contract_term_months:6,discount_amount:50}),
  contract('farahRenew',today,{branch_id:'farah',contract_operation:'update'}),
  contract('oldRenew','2020-01-01',{contract_operation:'update'}),
  contract('superseded',today,{contract_operation:'update',finance_active:false})
 ]
 const data={branches,contracts}
 const report=buildReport('today',{allTime:true,start:'2020-01-01',end:'2020-01-01'},data)
 assert.equal(report.filters.start,today);assert.equal(report.filters.end,today)
 assert.equal(metric(report,'count'),1);assert.equal(metric(report,'renewals'),2);assert.equal(metric(report,'renewalYear'),1);assert.equal(metric(report,'renewalHalfYear'),1)
 assert.deepEqual(report.sections.find(s=>s.title==='renewalDetails').rows.map(r=>[r.contract,r.amountAfterCommission,r.discountAmount]),[['renew',5250,50],['farahRenew',5200,0]])
 assert.deepEqual(report.sections.find(s=>s.title==='renewalsByBranch').rows.map(r=>[r.branchName,r.renewals]),[['Kabul',1],['Farah',1]])
 assert.ok(report.notes.includes('branchContractsNote'))
 assert.equal(metric(buildReport('today',{...filters,branchId:'b'},data),'renewals'),1)
 assert.equal(metric(buildReport('today',{...filters,term:'6'},data),'renewals'),1)
})
test('salary selected month and all payment history',()=>{const r=buildReport('salary',{...filters,employeeId:'e'},{employees:[{id:'e',full_name:'Name',salary:10000}],finance:[{record_type:'salary',employee_id:'e',record_date:'2026-08-01',amount:10000},{record_type:'salary',employee_id:'e',record_date:'2026-09-05',amount:4000}]});assert.equal(metric(r,'remaining'),6000);assert.equal(metric(r,'totalPaid'),14000);assert.equal(r.sections[0].rows.length,2)})
test('branch closing balance includes earlier debts after commission and excludes company debt',()=>{const contracts=[contract('prior','2026-08-01'),contract('now','2026-09-06'),contract('company','2026-09-06',{payment_responsibility:'company'})];const finance=[{record_type:'collection',contract_id:'prior',amount:1000,record_date:'2026-09-06'}];const r=buildReport('branch',{...filters,branchId:'b',mode:'finance'},{...base,contracts,finance});assert.equal(metric(r,'received'),1000);assert.equal(metric(r,'closing'),8720);assert.equal(metric(r,'count'),2)})
test('inventory includes stock, branch, technician and sale movements in range',()=>{const r=buildReport('inventory',filters,{branches:base.branches,stock:[{kind:'device',quantity:10,received_on:'2026-09-05'}],bd:[{branch_id:'b',quantity:2,assigned_on:'2026-09-06'}],ts:[{technician_id:'t',quantity:3,assigned_on:'2026-09-10'}],technicians:[{id:'t',full_name:'Tech'}],sales:[{sale_date:'2026-09-11',quantity:1}]});assert.equal(metric(r,'devicesAdded'),10);assert.equal(metric(r,'devicesAssigned'),2);assert.equal(metric(r,'simsAssigned'),3);assert.equal(r.sections[0].rows.length,3)})
test('company matching and expense totals',()=>{const r=buildReport('company',{...filters,companyId:'c'},{...base,companies:[{id:'c',name:'Company'}],contracts:[contract('1','2026-09-06',{contract_data:{transportation_company_id:'c',plate_number:'P1'}})]});assert.equal(metric(r,'count'),1);assert.equal(r.sections[1].rows[0].plate,'P1');assert.equal(metric(buildReport('expenses',filters,{expenses:[{expense_date:'2026-09-05',amount:123.45},{expense_date:'2026-10-01',amount:100}]}),'total'),123.45)})
test('expense reports filter an inclusive date range and one or multiple categories',()=>{
 const expenses=[
  {expense_date:'2026-09-05',category:'Fuel',reason:'A',amount:10},
  {expense_date:'2026-09-06',category:'Office Rent',reason:'B',amount:20},
  {expense_date:'2026-09-10',category:'Fuel',reason:'C',amount:30},
  {expense_date:'2026-09-11',category:'Fuel',reason:'Outside',amount:40},
  {expense_date:'2026-09-07',reason:'Legacy',amount:5}
 ]
 const fuel=buildReport('expenses',{...filters,expenseCategories:['Fuel']},{expenses})
 assert.equal(metric(fuel,'total'),40);assert.deepEqual(fuel.sections[0].rows.map(row=>row.reason),['A','C'])
 const several=buildReport('expenses',{...filters,expenseCategories:['Fuel','Office Rent']},{expenses})
 assert.equal(metric(several,'total'),60);assert.equal(several.sections[0].rows.length,3)
 const all=buildReport('expenses',{...filters,expenseCategories:[]},{expenses})
 assert.equal(metric(all,'total'),65);assert.equal(all.sections[0].rows.find(row=>row.reason==='Legacy').category,'Miscellaneous Expenses')
 assert.throws(()=>buildReport('expenses',{...filters,expenseCategories:['Unknown']},{expenses}),/invalid/)
})
test('invalid ranges and missing required selections fail',()=>{assert.throws(()=>buildReport('ministry',{start:'2026-09-10',end:'2026-09-05'},base));assert.throws(()=>buildReport('branch',filters,base));assert.throws(()=>buildReport('salary',filters,{}))})

test('branch reports include unpaid renewals separately with date, branch and term filters',()=>{
 const data={...base,contracts:[...base.contracts,
 contract('six','2026-09-10',{contract_term_months:6,contract_data:{contract_type:'renewal',plate_number:'R',imei:'001',sim_number:'009',company_name:'Company'}}),
 contract('legacy','2026-09-05',{contract_data:{history_action:'renewal'}}),
 contract('outsideRenewal','2026-09-11',{contract_operation:'update'}),
 contract('otherBranch','2026-09-06',{branch_id:'other',contract_operation:'update'}),
 contract('oldRenewal','2026-09-06',{finance_active:false,contract_operation:'update'})]};
 for(const mode of ['installations','finance']){
 const report=buildReport('branch',{...filters,branchId:'b',mode},data);
 assert.equal(metric(report,'count'),2);assert.equal(metric(report,'renewals'),3);assert.equal(metric(report,'renewalYear'),2);assert.equal(metric(report,'renewalHalfYear'),1);
 const rows=report.sections.find(s=>s.title==='renewalDetails').rows;assert.deepEqual(rows.map(r=>r.contract),['legacy','renew','six']);assert.equal(rows[2].imei,'001');assert.equal(rows[2].sim,'009');assert.equal(rows[2].companyName,'Company');
 assert.ok(report.notes.includes('branchContractsNote'));assert.ok(!report.notes.includes('installationNote'));
 }
 const six=buildReport('branch',{...filters,branchId:'b',term:'6'},data);assert.equal(metric(six,'renewals'),1);
 const all=buildReport('branch',{allTime:true,branchId:'b'},data);assert.equal(metric(all,'renewals'),4);
 const none=buildReport('branch',{...filters,branchId:'b'},{...base,contracts:[]});assert.equal(metric(none,'renewals'),0);
})

test('branch contract total includes installations and renewals after their own discount and commission',()=>{
 const branches=[{id:'b',branch_name:'Kabul',install_one_year_amount:200,install_six_month_amount:150,update_one_year_amount:300,update_six_month_amount:100},{id:'other',branch_name:'Farah',install_one_year_amount:400}]
 const contracts=[
  contract('install','2026-09-05',{discount_amount:250}),
  contract('six','2026-09-06',{contract_term_months:6,payment_responsibility:'company'}),
  contract('renew','2026-09-07',{contract_operation:'update',discount_amount:50}),
  contract('other','2026-09-07',{branch_id:'other'}),
  contract('old','2026-09-07',{finance_active:false}),
  contract('outside','2026-09-11')
 ]
 for(const mode of ['installations','finance']){
  const report=buildReport('branch',{...filters,branchId:'b',mode},{branches,contracts})
  assert.equal(metric(report,'branchContractTotal'),15250)
  assert.equal(metric(report,'count'),2)
  assert.equal(metric(report,'renewals'),1)
 }
 assert.equal(metric(buildReport('branch',{...filters,branchId:'b',term:'6'},{branches,contracts}),'branchContractTotal'),5250)
 assert.equal(metric(buildReport('branch',{...filters,branchId:'b',start:'2026-09-07',end:'2026-09-07'},{branches,contracts}),'branchContractTotal'),5050)
 assert.equal(metric(buildReport('branch',{...filters,branchId:'b'},{branches,contracts:[]}),'branchContractTotal'),0)
})

test('renewal counts, detail duration and filters use the months entered in the contract',()=>{
 const contracts=[contract('six','2026-09-06',{contract_operation:'update',contract_term_months:12,contract_data:{service_months:'6'}}),contract('year','2026-09-07',{contract_operation:'update',contract_term_months:null,contract_data:{service_months:'۱۲'}})];
 const data={...base,contracts};const r=buildReport('branch',{...filters,branchId:'b'},data);
 assert.equal(metric(r,'renewals'),2);assert.equal(metric(r,'renewalHalfYear'),1);assert.equal(metric(r,'renewalYear'),1);
 assert.deepEqual(r.sections.find(s=>s.title==='renewalDetails').rows.map(r=>r.term),[6,12]);
 assert.equal(metric(buildReport('branch',{...filters,branchId:'b',term:'6'},data),'renewals'),1);
 assert.equal(metric(buildReport('branch',{...filters,branchId:'b',term:'12'},data),'renewals'),1);
})
