// QR stock follows the contract's technician (or the technician's branch).
export function qrContractOptions(codes, assignments, technicians, contracts, contract, { currentId = contract.id, parentId = contract.parent_contract_id } = {}) {
  const ancestors = new Set()
  const byId = new Map(contracts.map(row => [row.id, row]))
  for (let id = parentId; id && !ancestors.has(id); id = byId.get(id)?.parent_contract_id) ancestors.add(id)
  const people = new Map(technicians.map(person => [person.id, person]))
  const held = new Set(assignments.filter(row => !row.returned_on && (contract.technician_id ? row.technician_id === contract.technician_id : contract.branch_id && people.get(row.technician_id)?.branch_id === contract.branch_id)).map(row => row.qr_code_id))
  return codes.filter(code => (code.id === contract.qr_code_id && Boolean(currentId)) || held.has(code.id) && !contracts.some(row => row.finance_active !== false && row.qr_code_id === code.id && row.id !== currentId && !ancestors.has(row.id)))
    .sort((a, b) => a.number.localeCompare(b.number))
}
