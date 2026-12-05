import test from 'node:test'
import assert from 'node:assert/strict'
import { formatSolarHijri, isoFromSolarDate, solarDateFromIso, solarMonthLength } from './solarHijri.js'

test('converts Gregorian contract dates to Afghanistan Solar Hijri dates', () => {
  assert.deepEqual(solarDateFromIso('2026-03-21'), { year: 1405, month: 1, day: 1 })
  assert.equal(formatSolarHijri('2026-11-07', { localized: false }), '1405/08/16')
  assert.equal(formatSolarHijri('2026-11-07'), '۱۴۰۵/۰۸/۱۶')
})

test('converts Solar Hijri form values back to ISO dates for storage', () => {
  assert.equal(isoFromSolarDate(1405, 1, 1), '2026-03-21')
  assert.equal(isoFromSolarDate(1405, 8, 16), '2026-11-07')
  assert.equal(isoFromSolarDate(1405, 12, solarMonthLength(1405, 12)), '2027-03-20')
})

test('round-trips dates around the Solar Hijri new year and month boundaries', () => {
  for (const iso of ['2025-03-20', '2025-03-21', '2026-03-20', '2026-03-21', '2026-09-22', '2027-03-20']) {
    const date = solarDateFromIso(iso)
    assert.equal(isoFromSolarDate(date.year, date.month, date.day), iso)
  }
})
