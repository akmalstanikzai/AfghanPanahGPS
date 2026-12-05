const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
const afghanMonths = ['حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله', 'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت']

const div = (a, b) => Math.floor(a / b)
const mod = (a, b) => a - Math.floor(a / b) * b

function gregorianToSolarParts(gy, gm, gd) {
  const gDaysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const jDaysInMonth = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29]
  let gy2 = gy - 1600
  let gm2 = gm - 1
  let gd2 = gd - 1
  let gDayNo = 365 * gy2 + div(gy2 + 3, 4) - div(gy2 + 99, 100) + div(gy2 + 399, 400)
  for (let index = 0; index < gm2; index += 1) gDayNo += gDaysInMonth[index]
  if (gm2 > 1 && ((gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0)) gDayNo += 1
  gDayNo += gd2
  let jDayNo = gDayNo - 79
  const jNp = div(jDayNo, 12053)
  jDayNo = mod(jDayNo, 12053)
  let jy = 979 + 33 * jNp + 4 * div(jDayNo, 1461)
  jDayNo = mod(jDayNo, 1461)
  if (jDayNo >= 366) {
    jy += div(jDayNo - 1, 365)
    jDayNo = mod(jDayNo - 1, 365)
  }
  let jm = 0
  while (jm < 11 && jDayNo >= jDaysInMonth[jm]) {
    jDayNo -= jDaysInMonth[jm]
    jm += 1
  }
  return { year: jy, month: jm + 1, day: jDayNo + 1 }
}

function solarToGregorianParts(jy, jm, jd) {
  const gDaysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const jDaysInMonth = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29]
  let jy2 = jy - 979
  let jm2 = jm - 1
  let jd2 = jd - 1
  let jDayNo = 365 * jy2 + div(jy2, 33) * 8 + div(mod(jy2, 33) + 3, 4)
  for (let index = 0; index < jm2; index += 1) jDayNo += jDaysInMonth[index]
  jDayNo += jd2
  let gDayNo = jDayNo + 79
  let gy = 1600 + 400 * div(gDayNo, 146097)
  gDayNo = mod(gDayNo, 146097)
  let leap = true
  if (gDayNo >= 36525) {
    gDayNo -= 1
    gy += 100 * div(gDayNo, 36524)
    gDayNo = mod(gDayNo, 36524)
    if (gDayNo >= 365) gDayNo += 1
    else leap = false
  }
  gy += 4 * div(gDayNo, 1461)
  gDayNo = mod(gDayNo, 1461)
  if (gDayNo >= 366) {
    leap = false
    gDayNo -= 1
    gy += div(gDayNo, 365)
    gDayNo = mod(gDayNo, 365)
  }
  let gm = 0
  while (gDayNo >= gDaysInMonth[gm] + (gm === 1 && leap ? 1 : 0)) {
    gDayNo -= gDaysInMonth[gm] + (gm === 1 && leap ? 1 : 0)
    gm += 1
  }
  return { year: gy, month: gm + 1, day: gDayNo + 1 }
}

const pad = value => String(value).padStart(2, '0')
const localizeDigits = value => String(value).replace(/\d/g, digit => persianDigits[digit])

export function isSolarLeapYear(year) {
  const start = solarToGregorianParts(year, 1, 1)
  const next = solarToGregorianParts(year + 1, 1, 1)
  return Date.UTC(next.year, next.month - 1, next.day) - Date.UTC(start.year, start.month - 1, start.day) === 366 * 86400000
}

export function solarMonthLength(year, month) {
  if (month <= 6) return 31
  if (month <= 11) return 30
  return isSolarLeapYear(year) ? 30 : 29
}

export function solarDateFromIso(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null
  return gregorianToSolarParts(Number(match[1]), Number(match[2]), Number(match[3]))
}

export function isoFromSolarDate(year, month, day) {
  const y = Number(year), m = Number(month), d = Number(day)
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) || m < 1 || m > 12 || d < 1 || d > solarMonthLength(y, m)) return ''
  const gregorian = solarToGregorianParts(y, m, d)
  return `${gregorian.year}-${pad(gregorian.month)}-${pad(gregorian.day)}`
}

export function formatSolarHijri(value, { localized = true, monthName = false } = {}) {
  const date = solarDateFromIso(value)
  if (!date) return ''
  const formatted = monthName ? `${date.day} ${afghanMonths[date.month - 1]} ${date.year}` : `${date.year}/${pad(date.month)}/${pad(date.day)}`
  return localized ? localizeDigits(formatted) : formatted
}

export { afghanMonths, localizeDigits }
