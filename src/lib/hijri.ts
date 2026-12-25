/**
 * Hijri (Islamic) calendar helpers.
 *
 * Converts a Gregorian date to its Hijri equivalent using the tabular
 * (arithmetic) Islamic calendar (the "civil" Islamic calendar, the same one
 * ICU's "islamic-civil" uses).
 *
 * Real moon-sighting can differ by one day from the tabular result, and the
 * Umm al-Qura calendar (used in Saudi Arabia) is a sighting-based table. When
 * the browser ships full ICU, `hijriFromIntl` reads the Umm al-Qura calendar
 * through Intl and is preferred for display; the arithmetic conversion stays as
 * the fallback and is what tests can rely on anywhere.
 */

export interface HijriDate {
  year: number
  month: number // 1-12
  day: number // 1-30
}

export const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  "Jumada al-Awwal",
  "Jumada al-Thani",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhu al-Qi'dah",
  "Dhu al-Hijjah",
] as const

export const HIJRI_MONTHS_ARABIC = [
  "محرم",
  "صفر",
  "ربيع الأول",
  "ربيع الآخر",
  "جمادى الأولى",
  "جمادى الآخرة",
  "رجب",
  "شعبان",
  "رمضان",
  "شوال",
  "ذو القعدة",
  "ذو الحجة",
] as const

/** Julian day number (integer, at noon UT) of a Gregorian date. */
export function gregorianToJd(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12)
  const y = year + 4800 - a
  const m = month + 12 * a - 3
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  )
}

/** The 30-year Islamic cycle's leap years: the 11 years with no "leap debt". */
export function isHijriLeapYear(year: number): boolean {
  return (14 + 11 * year) % 30 < 11
}

/**
 * Gregorian date -> Hijri date, tabular Islamic calendar.
 * Follows the standard civil-epoch arithmetic (Julian day 1948440 = 1
 * Muharram 1 AH, July 16, 622 CE).
 */
export function toHijri(date: Date): HijriDate {
  const jd = gregorianToJd(date.getFullYear(), date.getMonth() + 1, date.getDate())
  // Days since the civil epoch (1 Muharram 1 AH).
  const days = jd - 1948440

  // 30-year cycle = 10631 days.
  let cycle = Math.floor(days / 10631)
  let rem = days % 10631
  if (rem < 0) {
    rem += 10631
    cycle -= 1
  }

  // Day of year within the cycle: find the year such that yearStart <= rem.
  let yearInCycle = 1
  let dayOfYear = rem
  while (yearInCycle <= 30) {
    const len = isHijriLeapYear(yearInCycle) ? 355 : 354
    if (dayOfYear < len) break
    dayOfYear -= len
    yearInCycle += 1
  }
  const year = cycle * 30 + yearInCycle

  // Months alternate 30, 29, starting with 30 for Muharram.
  let month = 1
  while (month <= 12) {
    const len = month % 2 === 1 ? 30 : month === 12 && isHijriLeapYear(year) ? 30 : 29
    if (dayOfYear < len) break
    dayOfYear -= len
    month += 1
  }

  return { year, month, day: dayOfYear + 1 }
}

/**
 * Read the Hijri date from the browser's Intl (Umm al-Qura when full ICU is
 * available). Returns null when the calendar is not supported.
 */
export function hijriFromIntl(date: Date): HijriDate | null {
  try {
    // Format the *local* calendar day (what the user sees), not the instant
    // in UTC - local midnight in UTC+ timezones is the previous UTC day.
    const localNoon = new Date(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12),
    )
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      timeZone: "UTC",
    }).formatToParts(localNoon)
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
    const year = get("year")
    const month = get("month")
    const day = get("day")
    if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null
    if (year < 1 || month < 1 || month > 12 || day < 1 || day > 30) return null
    return { year, month, day }
  } catch {
    return null
  }
}

/** Best available Hijri date: Intl (Umm al-Qura) when present, else tabular. */
export function bestHijri(date: Date): HijriDate {
  return hijriFromIntl(date) ?? toHijri(date)
}

/** "12 Rajab 1448 AH" */
export function formatHijri(hijri: HijriDate): string {
  return `${hijri.day} ${HIJRI_MONTHS[hijri.month - 1]} ${hijri.year} AH`
}

/** Days from `from` until the next occurrence of a Hijri month (0 = today). */
export function daysUntilHijriMonth(targetMonth: number, from = new Date()): number {
  for (let offset = 0; offset <= 400; offset++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset)
    if (bestHijri(d).month === targetMonth) return offset
  }
  return 0
}

/** Days from `from` until the next occurrence of a Hijri day (e.g. 1 Ramadan). */
export function daysUntilHijriDate(targetMonth: number, targetDay: number, from = new Date()): number {
  for (let offset = 0; offset <= 400; offset++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset)
    const h = bestHijri(d)
    if (h.month === targetMonth && h.day === targetDay) return offset
  }
  return 0
}
