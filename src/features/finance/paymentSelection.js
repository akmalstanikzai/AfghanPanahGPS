export const selectedPaymentRows = (rows, selectedIds) => {
  const selected = new Set(selectedIds)
  return rows.filter(row => selected.has(row.contract.id) && Number(row.remaining) > 0)
}

export const selectedPaymentRemaining = (rows, selectedIds) => selectedPaymentRows(rows, selectedIds)
  .reduce((total, row) => Math.round((total + Number(row.remaining || 0)) * 100) / 100, 0)

export function allocateSelectedPayment(rows, selectedIds, amount) {
  const selected = selectedPaymentRows(rows, selectedIds)
  const payment = Math.round(Number(amount) * 100)
  const balances = selected.map(row => Math.round(Number(row.remaining) * 100))
  const total = balances.reduce((sum, value) => sum + value, 0)
  if (!Number.isFinite(payment) || payment <= 0 || payment > total) return []

  // Spread the balance left after this payment as evenly as possible. Contracts
  // whose existing balance is already below the equal share keep that balance.
  const finalBalances = Array(selected.length).fill(0)
  const ordered = balances.map((balance, index) => ({ balance, index })).sort((a, b) => a.balance - b.balance || a.index - b.index)
  let remaining = total - payment
  let start = 0
  while (start < ordered.length) {
    const active = ordered.length - start
    const share = Math.floor(remaining / active)
    if (ordered[start].balance > share) break
    finalBalances[ordered[start].index] = ordered[start].balance
    remaining -= ordered[start].balance
    start += 1
  }
  if (start < ordered.length) {
    const active = ordered.length - start
    const share = Math.floor(remaining / active)
    let extra = remaining % active
    for (let index = start; index < ordered.length; index += 1) {
      finalBalances[ordered[index].index] = share + (extra > 0 ? 1 : 0)
      if (extra > 0) extra -= 1
    }
  }

  return selected.map((row, index) => ({ row, amount: (balances[index] - finalBalances[index]) / 100 })).filter(item => item.amount > 0)
}
