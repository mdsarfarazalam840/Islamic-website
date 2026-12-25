import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  bestHijri,
  daysUntilHijriDate,
  daysUntilHijriMonth,
  formatHijri,
  gregorianToJd,
  hijriFromIntl,
  isHijriLeapYear,
  toHijri,
} from "./hijri"

const at = (iso: string) => new Date(`${iso}T12:00:00`)

describe("hijri calendar", () => {
  it("computes the Julian day of known Gregorian dates", () => {
    assert.equal(gregorianToJd(2000, 1, 1), 2451545)
    assert.equal(gregorianToJd(2024, 3, 11), 2460381)
  })

  it("marks the 11 leap years of the 30-year cycle", () => {
    const leaps = []
    for (let y = 1; y <= 30; y++) if (isHijriLeapYear(y)) leaps.push(y)
    assert.equal(leaps.length, 11)
    assert.ok(leaps.includes(2) && leaps.includes(5))
  })

  it("converts known dates (1 Ramadan 1445 = 11 March 2024)", () => {
    assert.deepEqual(toHijri(at("2024-03-11")), { year: 1445, month: 9, day: 1 })
    assert.deepEqual(toHijri(at("2025-03-01")), { year: 1446, month: 9, day: 1 })
  })

  it("is monotonic across a full year", () => {
    let prev = toHijri(at("2025-01-01"))
    const start = at("2025-01-01").getTime()
    for (let i = 1; i < 370; i++) {
      const cur = toHijri(new Date(start + i * 86_400_000))
      // Same year: either the same month with day+1, or the first day of the
      // next month. Past the last month the year rolls over to 1/1.
      const prevMonthLen = prev.month % 2 === 1 ? 30 : prev.month === 12 && isHijriLeapYear(prev.year) ? 30 : 29
      if (cur.year === prev.year && prev.day < prevMonthLen) {
        assert.equal(cur.month, prev.month, `day ${i}`)
        assert.equal(cur.day, prev.day + 1, `day ${i}`)
      } else if (cur.year === prev.year) {
        assert.equal(cur.month, prev.month + 1, `day ${i}`)
        assert.equal(cur.day, 1, `day ${i}`)
      } else {
        assert.equal(cur.year, prev.year + 1, `day ${i}`)
        assert.equal(cur.month, 1, `day ${i}`)
        assert.equal(cur.day, 1, `day ${i}`)
      }
      prev = cur
    }
  })

  it("reads the Umm al-Qura calendar through Intl when available", () => {
    const intl = hijriFromIntl(at("2024-06-16"))
    if (intl) assert.deepEqual(intl, { year: 1445, month: 12, day: 10 })
  })

  it("formats a Hijri date", () => {
    assert.equal(formatHijri({ year: 1448, month: 7, day: 12 }), "12 Rajab 1448 AH")
  })

  it("counts days to the next Ramadan", () => {
    assert.equal(daysUntilHijriMonth(9, at("2025-03-01")), 0)
    // 1 Ramadan 1447 falls on 18 Feb 2026: 323 days after 1 Apr 2025.
    const d = daysUntilHijriMonth(9, at("2025-04-01"))
    assert.ok(d > 300 && d < 340, `got ${d}`)
    const one = daysUntilHijriDate(10, 1, at("2025-03-01"))
    assert.ok(one > 28 && one < 33, `got ${one}`)
  })

  it("bestHijri always returns a valid date", () => {
    const h = bestHijri(at("2026-12-21"))
    assert.ok(h.year >= 1448 && h.month >= 1 && h.month <= 12 && h.day >= 1 && h.day <= 30)
  })
})
