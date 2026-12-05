const day = 86_400_000
const timestamp = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return NaN
  const time = Date.parse(`${value}T00:00:00Z`)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : NaN
}

export function verificationTimeline(contract) {
  const start = timestamp(contract.starts_on), end = timestamp(contract.expires_on), today = timestamp(contract.as_of)
  const days = Math.round((end - start) / day)
  if (!Number.isFinite(days) || days <= 0 || !Number.isFinite(today)) return { percent: 0, duration: null, unit: 'days' }
  const first = new Date(start), last = new Date(end)
  const months = (last.getUTCFullYear() - first.getUTCFullYear()) * 12 + last.getUTCMonth() - first.getUTCMonth()
  const lastDay = new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 0)).getUTCDate()
  const wholeMonths = months > 0 && last.getUTCDate() === Math.min(first.getUTCDate(), lastDay)
  return {
    percent: Math.round(Math.min(100, Math.max(0, (today - start) / (end - start) * 100))),
    duration: wholeMonths ? months : days,
    unit: wholeMonths ? 'months' : 'days',
  }
}
