export const QR_PUBLIC_ORIGIN = 'https://verification.panahgps.com'
export const QR_NUMBER_PATTERN = /^[1-9]\d{7}$/

export function publicQrUrl(number) {
  if (!QR_NUMBER_PATTERN.test(number)) throw new Error('Invalid QR number')
  return new URL(`/scan/${number}`, QR_PUBLIC_ORIGIN).href
}

export function generateQrNumbers(existing = [], count = 5) {
  if (![1, 5].includes(count)) throw new Error('Choose one or five QR codes')
  const used = new Set(existing)
  const result = []
  while (result.length < count) {
    const value = new Uint32Array(1)
    crypto.getRandomValues(value)
    // Rejection sampling keeps the distribution uniform.
    if (value[0] >= 4230000000) continue
    const number = String(10000000 + value[0] % 90000000)
    if (!used.has(number)) { used.add(number); result.push(number) }
  }
  return result
}

export function qrInventory(codes, assignments, technicians, contracts = []) {
  const people = new Map(technicians.map(technician => [technician.id, technician]))
  const active = new Map(assignments.filter(assignment => !assignment.returned_on).map(assignment => [assignment.qr_code_id, assignment]))
  return codes.map(code => {
    const assignment = active.get(code.id)
    const linked = contracts.filter(contract => contract.qr_code_id === code.id && contract.finance_active !== false).sort((a, b) => String(b.starts_on || '').localeCompare(String(a.starts_on || '')))
    return { ...code, contract: linked[0] || null, url: publicQrUrl(code.number), assignment: assignment ? { ...assignment, technician: people.get(assignment.technician_id) } : null }
  })
}
