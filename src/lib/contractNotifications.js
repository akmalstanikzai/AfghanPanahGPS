export const kabulToday = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date())

export function expiredContractNotifications(records, today = kabulToday()) {
  const current = records.filter(record => record.finance_active !== false)
  const extendedIds = new Set(current.map(record => record.parent_contract_id).filter(Boolean))
  return current
    .filter(record => /^\d{4}-\d{2}-\d{2}$/.test(record.expires_on || '')
      && record.expires_on < today
      && record.status !== 'renewed'
      && !extendedIds.has(record.id))
    .sort((a, b) => b.expires_on.localeCompare(a.expires_on) || String(a.contract_number).localeCompare(String(b.contract_number)))
}
