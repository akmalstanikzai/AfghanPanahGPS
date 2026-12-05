import * as XLSX from 'xlsx'
import { translate } from './i18n.js'
import { normalizedNid } from './staffStatus.js'
const common = [['full_name','fullName','Full name'],['father_name','fatherName',"Father's name"],['phone_number','phone','Phone number'],['nid','nid','NID'],['branch_id','branchName','Branch']]
export const staffColumns = kind => kind === 'technician' ? [...common,['assigned_location','assignedLocation','Assigned location'],['status','status','Status']] : [...common,['department','department','Department'],['position','position','Position'],['joining_date','joiningDate','Joining date'],['employee_type','employeeType','Employee type'],['employment_status','employmentStatus','Employment status'],['address','address','Address'],['emergency_contact','emergencyContact','Emergency contact'],['salary','salary','Salary']]
const text = value => String(value ?? '').trim()
const normalize = value => text(value).toLowerCase().replace(/[\s_]+/g,'')
const heading = (column,t) => t[column[1]] || column[2]
export function staffWorkbook(kind, records, branches, t, template = false) {
  const columns = staffColumns(kind), data = [columns.map(column => heading(column,t))]
  if (!template) for (const record of records) data.push(columns.map(([key]) => key === 'branch_id' ? (record.branch_id ? branches.find(branch => branch.id === record.branch_id)?.branch_name || record.branch_id : t.mainOffice || 'Main office') : record[key] ?? ''))
  const sheet = XLSX.utils.aoa_to_sheet(data)
  sheet['!cols'] = columns.map(() => ({ wch: 23 }))
  const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook,sheet,'Staff')
  return workbook
}
export function parseStaffRows(rows, kind, branches, existing, t) {
  const columns = staffColumns(kind), seen = new Set(existing.map(record => normalizedNid(record.nid)))
  const locales = ['en','fa','ps'].map(translate), aliases = new Map()
  columns.forEach(column => [column[0],column[2],...locales.map(locale => heading(column,locale))].forEach(label => aliases.set(normalize(label),column[0])))
  const enumValue = (value, values) => values.find(([canonical,key]) => normalize(value) === normalize(canonical) || locales.some(locale => normalize(value) === normalize(locale[key])))?.[0]
  return rows.filter(row => Object.values(row).some(value => text(value))).map((row,index) => {
    const data = {}; for (const [header,value] of Object.entries(row)) { const key = aliases.get(normalize(header)); if (key) data[key] = text(value) }
    const fail = field => { throw new Error(`${t.excelRow || 'Row'} ${index+2}: ${field}`) }
    const required = kind === 'technician' ? ['full_name','father_name','phone_number','nid','assigned_location'] : ['full_name','father_name','phone_number','nid','department','position','joining_date','address','emergency_contact','salary']
    for (const key of required) if (!data[key]) fail(`${heading(columns.find(column => column[0] === key),t)} — ${t.required || 'Required'}`)
    data.nid = normalizedNid(data.nid)
    if (seen.has(data.nid)) fail(`${t.duplicateNid || 'Duplicate NID'}: ${data.nid}`)
    seen.add(data.nid)
    const branchName = normalize(data.branch_id)
    if (!branchName || ['mainoffice',...locales.map(locale => normalize(locale.mainOffice))].includes(branchName)) data.branch_id = null
    else { const matches = branches.filter(branch => normalize(branch.branch_name) === branchName || normalize(branch.id) === branchName); if (matches.length !== 1) fail(t.invalidBranch || 'Branch not found or ambiguous'); data.branch_id = matches[0].id }
    const statusKey = kind === 'technician' ? 'status' : 'employment_status'
    data[statusKey] = enumValue(data[statusKey] || 'active',[['active','active'],['inactive','inactive'],['suspended','suspended']])
    if (!data[statusKey]) fail(t.invalidStatus || 'Invalid status')
    if (kind === 'employee') {
      data.employee_type = enumValue(data.employee_type || 'full_time',[['full_time','fullTime'],['part_time','partTime'],['contract','contract']])
      if (!data.employee_type) fail(t.employeeType || 'Employee type')
      data.department = ['IT','HR','Admin','Finance','Technical'].find(value => normalize(value) === normalize(data.department))
      if (!data.department) fail(t.department || 'Department')
      data.salary = Number(data.salary.replace(/,/g,'')); if (!Number.isFinite(data.salary) || data.salary < 0) fail(t.salary || 'Salary')
      if (/^\d+(\.\d+)?$/.test(data.joining_date)) { const parsed = XLSX.SSF.parse_date_code(Number(data.joining_date)); data.joining_date = parsed ? `${parsed.y}-${String(parsed.m).padStart(2,'0')}-${String(parsed.d).padStart(2,'0')}` : '' }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data.joining_date) || Number.isNaN(Date.parse(data.joining_date)) || new Date(data.joining_date).toISOString().slice(0,10) !== data.joining_date) fail(t.joiningDate || 'Joining date')
      data.documents = []
    }
    return data
  })
}
