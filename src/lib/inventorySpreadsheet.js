import * as XLSX from 'xlsx'

const normalize = (value) => String(value ?? '').normalize('NFKC').trim().toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u200d]/g, '').replace(/[\s_-]+/g, '')
const safeFilePart = (value) => String(value || 'assignments').trim().replace(/[^a-z0-9]+/gi, '-').replace(/(^-|-$)/g, '').toLowerCase()

const dateValue = (value) => {
  if (typeof value === 'number') {
    const date = XLSX.SSF.parse_date_code(value)
    return date ? `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}` : ''
  }
  const text = String(value ?? '').trim()
  if (!text) return ''
  const direct = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)
  if (direct) return `${direct[1]}-${direct[2].padStart(2, '0')}-${direct[3].padStart(2, '0')}`
  const parsed = new Date(text)
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10)
}

const headersFor = (kind, assigneeLabel) => kind === 'device'
  ? [assigneeLabel, 'Device Model', 'Device IMEI', 'Quantity', 'Date']
  : [assigneeLabel, 'SIM Provider Name', 'SIM Number', 'Quantity', 'Date']

const downloadWorkbook = (rows, filename) => {
  const sheet = XLSX.utils.json_to_sheet(rows)
  sheet['!cols'] = Object.keys(rows[0] || {}).map((key) => ({ wch: Math.max(14, key.length + 3) }))
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, 'Assignments')
  XLSX.writeFile(workbook, `${filename}.xlsx`, { compression: true })
}

export function downloadAssignmentTemplate({ kind, assigneeLabel, filename }) {
  const headers = headersFor(kind, assigneeLabel)
  const sheet = XLSX.utils.aoa_to_sheet([headers])
  sheet['!cols'] = headers.map((header) => ({ wch: Math.max(14, header.length + 3) }))
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, 'Assignments')
  XLSX.writeFile(workbook, `${safeFilePart(filename)}-template.xlsx`, { compression: true })
}

export function downloadAssignments({ kind, assigneeLabel, assigneeNameKey, assigneeIdKey, assignments, assignees, filename }) {
  const names = new Map(assignees.map((item) => [item.id, item[assigneeNameKey]]))
  const rows = assignments.map((assignment) => kind === 'device'
    ? { [assigneeLabel]: names.get(assignment[assigneeIdKey]) || '', 'Device Model': assignment.device_model || '', 'Device IMEI': assignment.device_imei || '', Quantity: Number(assignment.quantity || 0), Date: assignment.assigned_on || '' }
    : { [assigneeLabel]: names.get(assignment[assigneeIdKey]) || '', 'SIM Provider Name': assignment.sim_provider_name || '', 'SIM Number': assignment.sim_number || '', Quantity: Number(assignment.quantity || 0), Date: assignment.assigned_on || '' })
  downloadWorkbook(rows.length ? rows : [Object.fromEntries(headersFor(kind, assigneeLabel).map((header) => [header, '']))], safeFilePart(filename))
}

const findValue = (row, candidates) => {
  const values = Object.entries(row)
  const found = values.find(([key]) => candidates.includes(normalize(key)))
  return found ? found[1] : ''
}

export async function parseAssignmentWorkbook(file, { kind, assigneeLabel, assigneeNameKey, assigneeIdKey, assignees }) {
  const data = await file.arrayBuffer()
  const workbook = XLSX.read(data, { type: 'array', cellDates: false })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  if (!sheet) return { valid: [], errors: ['The Excel file does not contain a worksheet.'] }
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true })
  if (!rows.length) return { valid: [], errors: ['The Excel file has no assignment rows.'] }
  const people = new Map()
  assignees.forEach((item) => {
    people.set(normalize(item[assigneeNameKey]), item.id)
    if (item.technician_code) people.set(normalize(item.technician_code), item.id)
    if (item.branch_code) people.set(normalize(item.branch_code), item.id)
  })
  const nameHeaders = assigneeIdKey === 'branch_id'
    ? ['branchname', 'branch', 'branchcode', 'نامنمایندگی', 'دڅانګېنوم', normalize(assigneeLabel)]
    : ['technicianname', 'technician', 'techniciancode', 'technicianid', 'fullname', 'نامتخنیکر', 'دتخنیکرنوم', normalize(assigneeLabel)]
  const errors = []
  const valid = []
  rows.forEach((row, index) => {
    const rowNumber = index + 2
    const name = String(findValue(row, nameHeaders)).trim()
    const item = kind === 'device'
      ? { [assigneeIdKey]: people.get(normalize(name)), device_model: String(findValue(row, ['devicemodel', 'model'])).trim(), device_imei: String(findValue(row, ['deviceimei', 'imei'])).trim(), quantity: Number(findValue(row, ['quantity', 'qty'])), assigned_on: dateValue(findValue(row, ['date', 'assignedon', 'assigneddate'])) }
      : { [assigneeIdKey]: people.get(normalize(name)), sim_provider_name: String(findValue(row, ['simprovidername', 'simprovider', 'providername'])).trim(), sim_number: String(findValue(row, ['simnumber', 'number'])).trim(), quantity: Number(findValue(row, ['quantity', 'qty'])), assigned_on: dateValue(findValue(row, ['date', 'assignedon', 'assigneddate'])) }
    const missing = []
    if (!name) missing.push(assigneeLabel)
    else if (!item[assigneeIdKey]) missing.push(`${assigneeLabel} (${name} was not found in the system)`)
    if (kind === 'device') { if (!item.device_model) missing.push('Device Model'); if (!item.device_imei) missing.push('Device IMEI') } else { if (!item.sim_provider_name) missing.push('SIM Provider Name'); if (!item.sim_number) missing.push('SIM Number') }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0 || (kind === 'device' && item.quantity !== 1)) missing.push('Quantity')
    if (!item.assigned_on) missing.push('Date')
    if (missing.length) errors.push(`Row ${rowNumber}: ${missing.join(', ')} is missing or invalid.`)
    else valid.push(item)
  })
  return { valid, errors }
}
