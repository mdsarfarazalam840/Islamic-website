"use client"

import { useCallback, useSyncExternalStore } from "react"
import {
  STREAK_STORAGE_KEY,
  currentStreak,
  dayKey,
  parseStreak,
  recordToday,
  type StreakState,
} from "@/lib/streak"

/**
 * Daily reading streak on this device, shared by the reader (which records it)
 * and any card that displays it.
 */

const listeners = new Set<() => void>()
let snapshot: StreakState | null = null

function read(): StreakState {
  if (snapshot) return snapshot
  if (typeof window === "undefined") return { days: [], best: 0 }
  try {
    snapshot = parseStreak(JSON.parse(localStorage.getItem(STREAK_STORAGE_KEY) ?? "null"))
  } catch {
    snapshot = { days: [], best: 0 }
  }
  return snapshot
}

function write(state: StreakState): void {
  snapshot = state
  try {
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* storage disabled - the session keeps working from memory */
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STREAK_STORAGE_KEY) return
    snapshot = null
    listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

/** Call from anywhere a reader consumes Quran text; idempotent within a day. */
export function recordReadingToday(): void {
  if (typeof window === "undefined") return
  const next = recordToday(read())
  if (next !== read()) write(next)
}

export function useStreak() {
  const state = useSyncExternalStore(
    subscribe,
    read,
    (): StreakState => ({ days: [], best: 0 }),
  )
  const streak = currentStreak(state)
  const todayRead = state.days.includes(dayKey(new Date()))
  const record = useCallback(() => recordReadingToday(), [])
  return { streak, best: state.best, todayRead, record }
}
