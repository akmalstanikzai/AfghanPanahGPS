import { netAmount } from '../../lib/contractFinance.js'
import { branchCommission } from '../../lib/branchCommission.js'
const normalize = value => String(value ?? '').trim().toLowerCase()
const cents = value => Math.round(Number(String(value ?? 0).replace(/,/g, '')) * 100)
const totalOf = (contract, branches) => {
  const net = cents(netAmount(contract))
  if (!contract.branch_id) return net
  const branch = branches.find(item => item.id === contract.branch_id)
  return Math.max(net - cents(branch ? branchCommission(branch, contract) : 0), 0)
}

export function financeBalances(contracts, records, branches, technicians) {
  const groups = new Map()
  for (const contract of contracts.filter(c => c.payment_responsibility !== 'company' && c.finance_active !== false)) {
    const ownerType = contract.branch_id ? 'branch' : 'technician'
    const ownerId = contract.branch_id || contract.technician_id
    if (!ownerId || !(totalOf(contract, branches) > 0)) continue
    const key = `${ownerType}:${ownerId}`
    if (!groups.has(key)) groups.set(key, { ownerId, ownerType, ownerName: ownerType === 'branch' ? branches.find(x => x.id === ownerId)?.branch_name : technicians.find(x => x.id === ownerId)?.full_name, contracts: [], total: 0, received: 0, remaining: 0 })
    const group = groups.get(key)
    const total = totalOf(contract, branches)
    const commission = ownerType === 'branch' ? Math.max(cents(netAmount(contract)) - total, 0) : 0
    group.contracts.push({ contract, ownerId, ownerType, total, commission, received: 0, remaining: total })
    group.total += total
  }
  const credits = []
  for (const record of records.filter(x => x.record_type === 'collection')) {
    const contract = contracts.find(x => x.id === record.contract_id)
    if (contract?.payment_responsibility === 'company' || contract?.finance_active === false || record.recipient_type === 'company') continue
    const key = contract ? (contract.branch_id ? `branch:${contract.branch_id}` : `technician:${contract.technician_id}`) : record.branch_id ? `branch:${record.branch_id}` : `technician:${record.technician_id}`
    const group = groups.get(key)
    if (!group) continue
    const amount = cents(record.amount)
    group.received += amount
    const row = group.contracts.find(x => x.contract.id === record.contract_id)
    if (row) {
      const applied = Math.min(amount, Math.max(row.total - row.received, 0))
      row.received += applied
      if (amount > applied) credits.push({ group, record, amount: amount - applied })
    } else credits.push({ group, record, amount })
  }
  // Only distribute a group receipt to contracts that existed when it was received.
  // Remaining credit must never silently pay a later contract.
  for (const credit of credits) {
    const paidAt = credit.record.created_at || (credit.record.record_date ? credit.record.record_date + 'T23:59:59.999Z' : null)
    const eligible = credit.group.contracts.filter(row => !row.contract.created_at || (paidAt && Date.parse(row.contract.created_at) <= Date.parse(paidAt)))
      .sort((a, b) => String(a.contract.created_at || '').localeCompare(String(b.contract.created_at || '')) || a.contract.id.localeCompare(b.contract.id))
    for (const row of eligible) {
      const applied = Math.min(Math.max(row.total - row.received, 0), credit.amount)
      row.received += applied
      credit.amount -= applied
      if (credit.amount <= 0) break
    }
  }
  for (const group of groups.values()) {
    group.remaining = 0
    for (const row of group.contracts) {
      row.remaining = Math.max(row.total - row.received, 0) / 100
      group.remaining += row.remaining
      row.total /= 100
      row.commission /= 100
      row.received /= 100
    }
    group.remaining = Math.round(group.remaining * 100) / 100
    group.total /= 100
    group.received /= 100
  }
  return [...groups.values()]
}

export function importFinanceRows(rows, { contracts, branches, technicians, employees, records, dateOf }) {
  const result = []
  const match = (items, field, value, label) => {
    const matches = items.filter(item => normalize(item[field]) === normalize(value))
    if (matches.length !== 1) throw new Error(`${label} "${value}" was not found or is ambiguous.`)
    return matches[0]
  }
  rows.forEach((input, index) => {
    const row = Object.fromEntries(Object.entries(input).map(([key, value]) => [normalize(key), value]))
    if (Object.values(row).every(value => normalize(value) === '')) return
    try {
      const type = normalize(row.type), amount = cents(row.amount) / 100
      if (!['collection', 'salary', 'income'].includes(type) || !Number.isFinite(amount) || amount <= 0) throw new Error('Enter a valid Type and positive Amount.')
      const record = { record_type: type, amount, record_date: dateOf(row.date) }
      if (type === 'collection') {
        const contract = normalize(row.contract) ? match(contracts, 'contract_number', row.contract, 'Contract') : null
        if (contract?.payment_responsibility === 'company') throw new Error('Record this payment in the transportation company payment list.')
        if (contract?.finance_active === false) throw new Error('Use the latest active contract version.')
        const branch = normalize(row.branch) ? match(branches, 'branch_name', row.branch, 'Branch') : null
        const technician = normalize(row.technician) ? match(technicians, 'full_name', row.technician, 'Technician') : null
        if (contract && ((branch && branch.id !== contract.branch_id) || (technician && technician.id !== contract.technician_id))) throw new Error('Contract and payment owner do not match.')
        const ownerId = contract ? contract.branch_id || contract.technician_id : branch?.id || technician?.id
        const ownerType = (contract ? contract.branch_id : branch) ? 'branch' : 'technician'
        if (!ownerId || (!contract && branch && technician)) throw new Error('Specify a Contract, Branch, or Technician for this payment.')
        const group = financeBalances(contracts, [...records, ...result], branches, technicians).find(x => x.ownerId === ownerId && x.ownerType === ownerType)
        if (!group || cents(amount) > cents(group.remaining)) throw new Error('Payment exceeds the remaining balance for this branch or technician.')
        Object.assign(record, { contract_id: contract?.id || null, branch_id: ownerType === 'branch' ? ownerId : null, technician_id: ownerType === 'technician' ? ownerId : null, recipient_type: ownerType })
      } else if (type === 'salary') {
        const employee = match(employees, 'full_name', row.employee, 'Employee')
        Object.assign(record, { employee_id: employee.id, note: employee.full_name })
      } else record.note = String(row.note || '').trim() || null
      result.push(record)
    } catch (error) { throw new Error(`Excel row ${index + 2}: ${error.message}`) }
  })
  return result
}
