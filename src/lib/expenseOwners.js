export function expenseOwnerOptions(branches, technicians, employees, t) {
 const entries=[{value:'admin',type:'admin',id:null,label:t.mainOffice || 'Main office'}]
 for(const [type,items,name,code,label] of [['branch',branches,'branch_name','branch_code',t.branch || 'Branch'],['technician',technicians,'full_name','technician_code',t.technician || 'Technician'],['employee',employees,'full_name','employee_code',t.employee || 'Employee']]) {
  for(const item of items) entries.push({value:`${type}:${item.id}`,type,id:item.id,label:`${label}: ${item[name]}${item[code] ? ` (${item[code]})` : ''}`})
 }
 return entries
}
