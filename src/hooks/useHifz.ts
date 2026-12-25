"use client"

import { useCallback, useSyncExternalStore } from "react"
import {
  HIFZ_STORAGE_KEY,
  dueCards,
  newCard,
  parseCards,
  schedule,
  type HifzCard,
  type HifzGrade,
  type HifzVerseContext,
} from "@/lib/hifz"

/**
 * Hifz cards on this device, stored like every other reader feature.
 *
 * Backed by useSyncExternalStore over localStorage so several mounted
 * components (the reader, the review panel) stay in sync within one tab, and
 * cross-tab updates arrive through the storage event.
 */

const listeners = new Set<() => void>()
let snapshot: Record<number, HifzCard> | null = null

function read(): Record<number, HifzCard> {
  if (snapshot) return snapshot
  if (typeof window === "undefined") return {}
  try {
    snapshot = parseCards(JSON.parse(localStorage.getItem(HIFZ_STORAGE_KEY) ?? "{}"))
  } catch {
    snapshot = {}
  }
  return snapshot
}

function write(cards: Record<number, HifzCard>): void {
  snapshot = cards
  try {
    localStorage.setItem(HIFZ_STORAGE_KEY, JSON.stringify(cards))
  } catch {
    /* storage disabled - the session keeps working from memory */
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== HIFZ_STORAGE_KEY) return
    snapshot = null
    listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

export function useHifz() {
  const cards = useSyncExternalStore(
    subscribe,
    read,
    (): Record<number, HifzCard> => ({}),
  )

  const grade = useCallback((ayah: number, g: HifzGrade) => {
    const current = read()[ayah] ?? newCard(ayah)
    write({ ...read(), [ayah]: schedule(current, g) })
  }, [])

  const add = useCallback((ayah: number, context?: HifzVerseContext) => {
    if (read()[ayah]) return
    // Due immediately: a newly memorized verse gets its first review now,
    // which is what schedules it into the future.
    write({ ...read(), [ayah]: newCard(ayah, Date.now(), context) })
  }, [])

  const remove = useCallback((ayah: number) => {
    const next = { ...read() }
    delete next[ayah]
    write(next)
  }, [])

  return {
    cards,
    due: dueCards(Object.values(cards)),
    add,
    grade,
    remove,
  }
}
