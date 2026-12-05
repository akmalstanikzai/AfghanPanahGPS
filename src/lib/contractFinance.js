export const moneyCents = value => Math.round(Number(String(value ?? 0).replace(/,/g, '')) * 100)
export const grossAmount = contract => Number(String(contract.contract_data?.total_amount_number || 0).replace(/[^0-9.]/g, '')) || 0
export const netAmount = contract => Math.max(moneyCents(grossAmount(contract)) - moneyCents(contract.discount_amount || 0), 0) / 100
export function paymentSummary(contract, records) {
  const received = records.filter(r => r.record_type === 'collection' && r.contract_id === contract.id).reduce((sum, r) => sum + moneyCents(r.amount), 0) / 100
  const total = netAmount(contract), remaining = Math.max(moneyCents(total) - moneyCents(received), 0) / 100
  return { total, received, remaining, status: remaining === 0 ? 'Paid' : received > 0 ? 'Partial paid' : 'Unpaid' }
}
export function companyBalances(contracts, records, companies) {
  const groups = new Map()
  for (const contract of contracts.filter(c => c.payment_responsibility === 'company' && c.finance_active !== false)) {
    const id = contract.transportation_company_id
    if (!groups.has(id)) groups.set(id, { id, name: companies.find(c => c.id === id)?.name || contract.contract_data?.company_name || 'Transportation company', contracts: [], gross: 0, discount: 0, total: 0, received: 0, remaining: 0 })
    const group = groups.get(id), summary = paymentSummary(contract, records)
    group.contracts.push({ contract, ...summary })
    group.gross += moneyCents(grossAmount(contract)); group.discount += moneyCents(contract.discount_amount || 0)
    for (const field of ['total', 'received', 'remaining']) group[field] += moneyCents(summary[field])
  }
  return [...groups.values()].map(group => ({ ...group, ...Object.fromEntries(['gross', 'discount', 'total', 'received', 'remaining'].map(field => [field, group[field] / 100])) }))
}
export function financeSettings(contract) {
  const gross = moneyCents(grossAmount(contract)), discount = moneyCents(contract.discount_amount || 0), initial = contract.payment_responsibility !== 'company' ? 0 : contract.payment_status_selection === 'Paid' ? gross - discount : contract.payment_status_selection === 'Unpaid' ? 0 : moneyCents(contract.initial_payment || 0)
  const responsibility = contract.payment_responsibility || 'assigned'
  const companyId = contract.contract_data?.transportation_company_id || null
  if (!Number.isFinite(discount) || discount < 0 || discount > gross) throw new Error('Discount must be between zero and the contract amount.')
  if (!Number.isFinite(initial) || initial < 0 || initial > gross - discount) throw new Error('Amount received must be between zero and the discounted total.')
  if (responsibility === 'company' && contract.payment_status_selection === 'Partial paid' && (initial <= 0 || initial >= gross - discount)) throw new Error('For Partial paid, enter an amount greater than zero and less than the discounted total.')
  if (responsibility === 'company' && !companyId) throw new Error('Select a transportation company first.')
  return { payment_responsibility: responsibility, transportation_company_id: responsibility === 'company' ? companyId : null, discount_amount: discount / 100, initial_payment: responsibility === 'company' ? initial / 100 : 0 }
}
