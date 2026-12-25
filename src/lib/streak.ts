/**
 * Daily reading streak.
 *
 * One entry per day the reader spent any time in the Quran, tracked on this
 * device like every other reader feature. A streak survives a day with no
 * reading only if that day is *today* - once midnight passes with nothing read,
 * the streak starts over.
 *
 * Pure functions only; the hook layer owns localStorage.
 */

export const STREAK_STORAGE_KEY = "noor-reading-streak"

export interface StreakState {
  /** Local date keys ("2026-12-21"), most recent last. */
  days: string[]
  /** Longest run ever, so a reset never loses the record. */
  best: number
}

const DAY_MS = 86_400_000

/** Local calendar day, not UTC - a reader's "today" is their own midnight. */
export function dayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

/** Record that the reader opened the Quran today; idempotent within a day. */
export function recordToday(state: StreakState, now = new Date()): StreakState {
  const today = dayKey(now)
  if (state.days.includes(today)) return state
  const days = [...state.days, today].slice(-400)
  return { days, best: Math.max(state.best, currentStreak({ days, best: state.best }, now)) }
}

/**
 * Consecutive days ending today (or yesterday: a streak is only broken once a
 * full day passes with no reading, so it still shows its value in the morning
 * before the first ayah of the day).
 */
export function currentStreak(state: StreakState, now = new Date()): number {
  const days = new Set(state.days)
  let cursor = new Date(now)
  if (!days.has(dayKey(cursor))) cursor = new Date(cursor.getTime() - DAY_MS)
  let streak = 0
  while (days.has(dayKey(cursor))) {
    streak += 1
    cursor = new Date(cursor.getTime() - DAY_MS)
  }
  return streak
}

/** Parse stored state defensively. */
export function parseStreak(raw: unknown): StreakState {
  if (!raw || typeof raw !== "object") return { days: [], best: 0 }
  const value = raw as Partial<StreakState>
  const days = Array.isArray(value.days)
    ? value.days.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
    : []
  return { days, best: typeof value.best === "number" && value.best >= 0 ? value.best : 0 }
}

/** Milestone worth celebrating on the share card, or null. */
export function milestone(streak: number): number | null {
  const marks = [3, 7, 14, 30, 60, 100, 365]
  return marks.includes(streak) ? streak : null
}
