export const normalizedNid = value => String(value || '').trim().replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
export function staffStatus(technician, employees = []) {
  const nid = normalizedNid(technician.nid)
  const statuses = [technician.status || 'active', ...employees.filter(employee => nid && normalizedNid(employee.nid) === nid).map(employee => employee.employment_status)]
  return statuses.includes('suspended') ? 'suspended' : statuses.includes('inactive') ? 'inactive' : 'active'
}
