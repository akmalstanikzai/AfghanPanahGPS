import React from 'react'
import { afghanMonths, isoFromSolarDate, localizeDigits, solarDateFromIso, solarMonthLength } from '../lib/solarHijri'

const yearsFor = date => {
  const current = solarDateFromIso(new Date().toISOString().slice(0, 10))?.year || 1405
  const years = Array.from({ length: 21 }, (_, index) => current - 10 + index)
  return date && !years.includes(date.year) ? [...years, date.year].sort((a, b) => a - b) : years
}

export default function SolarHijriDateInput({ value, onChange, ariaLabel, required = false }) {
  const date = solarDateFromIso(value)
  const year = date?.year || ''
  const month = date?.month || ''
  const day = date?.day || ''
  const setDate = (nextYear, nextMonth, nextDay) => {
    const y = Number(nextYear || year)
    const m = Number(nextMonth || month || 1)
    const maxDay = y ? solarMonthLength(y, m) : 31
    const d = Math.min(Number(nextDay || day || 1), maxDay)
    onChange(isoFromSolarDate(y, m, d))
  }
  const selectClass = 'w-full border p-2 rounded-md bg-white'
  return <div className="grid grid-cols-3 gap-1" dir="rtl" aria-label={ariaLabel}>
    <select aria-label="Solar Hijri year" required={required} value={year} onChange={event => setDate(event.target.value, month, day)} className={selectClass}>
      {!year && <option value="">سال</option>}
      {yearsFor(date).map(item => <option key={item} value={item}>{localizeDigits(item)}</option>)}
    </select>
    <select aria-label="Solar Hijri month" required={required} value={month} onChange={event => setDate(year, event.target.value, day)} className={selectClass}>
      {!month && <option value="">ماه</option>}
      {afghanMonths.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
    </select>
    <select aria-label="Solar Hijri day" required={required} value={day} onChange={event => setDate(year, month, event.target.value)} className={selectClass}>
      {!day && <option value="">روز</option>}
      {Array.from({ length: year && month ? solarMonthLength(year, month) : 31 }, (_, index) => index + 1).map(item => <option key={item} value={item}>{localizeDigits(item)}</option>)}
    </select>
  </div>
}
