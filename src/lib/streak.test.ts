import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  currentStreak,
  dayKey,
  milestone,
  parseStreak,
  recordToday,
  type StreakState,
} from "./streak"

const at = (iso: string) => new Date(`${iso}T12:00:00`)

describe("reading streak", () => {
  it("keys days by the local calendar day", () => {
    assert.equal(dayKey(at("2026-12-21")), "2026-12-21")
    assert.equal(dayKey(new Date(2026, 0, 5)), "2026-01-05")
  })

  it("records today once", () => {
    const now = at("2026-12-21")
    const once = recordToday({ days: [], best: 0 }, now)
    assert.deepEqual(once.days, ["2026-12-21"])
    assert.equal(recordToday(once, now), once)
  })

  it("counts consecutive days", () => {
    const state = { days: ["2026-12-19", "2026-12-20", "2026-12-21"], best: 3 }
    assert.equal(currentStreak(state, at("2026-12-21")), 3)
  })

  it("keeps counting a streak that ends yesterday", () => {
    const state = { days: ["2026-12-19", "2026-12-20"], best: 2 }
    assert.equal(currentStreak(state, at("2026-12-21")), 2)
  })

  it("drops a streak after a missed full day", () => {
    const state = { days: ["2026-12-18", "2026-12-19"], best: 2 }
    assert.equal(currentStreak(state, at("2026-12-21")), 0)
  })

  it("remembers the best run across resets", () => {
    let state: StreakState = { days: [], best: 0 }
    for (const day of ["2026-12-01", "2026-12-02", "2026-12-03"]) state = recordToday(state, at(day))
    assert.equal(state.best, 3)
    state = recordToday(state, at("2026-12-10"))
    assert.equal(state.best, 3)
    assert.equal(currentStreak(state, at("2026-12-10")), 1)
  })

  it("parses stored state defensively", () => {
    assert.deepEqual(parseStreak(null), { days: [], best: 0 })
    assert.deepEqual(parseStreak({ days: ["2026-12-21", "junk"], best: 4 }), {
      days: ["2026-12-21"],
      best: 4,
    })
  })

  it("flags only real milestones", () => {
    assert.equal(milestone(7), 7)
    assert.equal(milestone(8), null)
  })
})
