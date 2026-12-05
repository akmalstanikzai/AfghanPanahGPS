// History snapshots contain the quantity immediately before each return.
// Match assignment IDs, not SIM/IMEI: a later reassignment is a new allocation.
export function remainingReturnRows(rows, history) {
 return rows.map(row => {
  const returns = history.filter(item => item.assignment_id === row.id && item.kind === row.kind)
  const limits = returns.map(item => Number(item.assignment_snapshot?.quantity) - Number(item.quantity)).filter(Number.isFinite)
  const quantity = Math.max(0, Math.min(Number(row.quantity), ...limits))
  return {...row, quantity}
 }).filter(row => row.quantity > 0)
}
