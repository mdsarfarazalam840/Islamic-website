/**
 * Daily Ayah Puzzle - pure helpers.
 *
 * Each puzzle is one short, well-known ayah whose English translation has been
 * split into word chips and shuffled. The reader rebuilds the ayah in order.
 *
 * The shuffle is deterministic per puzzle, so every visitor sees the same
 * shuffled chips for a given day (the widget is shareable: "I solved today's
 * puzzle" means the same puzzle for everyone). The data layer that resolves
 * the actual ayahs from the Quran files lives in puzzlePool.ts; everything here
 * is I/O-free so it can be unit tested.
 */

export interface PuzzleItem {
  /** Stable id: `${surahNumber}:${ayahNumber}` */
  id: string
  surahNumber: number
  ayahNumber: number
  surahName: string
  surahNameArabic: string
  /** Display reference, e.g. "Ash-Sharh 94:5" */
  reference: string
  arabic: string
  translation: string
  /** Translation split into display chips, in the correct order. */
  words: string[]
  /** Link to the ayah in the reader. */
  href: string
}

/** First day the puzzle counts from: 2026-12-24 (local midnight), puzzle #1. */
export const PUZZLE_LAUNCH = { year: 2026, month: 11, day: 24 } as const

const DAY_MS = 86_400_000

/** Local calendar day as a whole number of days since the Unix epoch. */
export function localDayNumber(date: Date = new Date()): number {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.round(local.getTime() / DAY_MS)
}

/** 1-based puzzle number for a day; days before launch clamp to #1. */
export function puzzleNumber(day: number): number {
  const launch = localDayNumber(new Date(PUZZLE_LAUNCH.year, PUZZLE_LAUNCH.month, PUZZLE_LAUNCH.day))
  return Math.max(1, day - launch + 1)
}

/** Index into the pool for a given day, wrapping in both directions. */
export function puzzleIndexForDay(day: number, poolSize: number): number {
  if (poolSize <= 0) return 0
  const launch = localDayNumber(new Date(PUZZLE_LAUNCH.year, PUZZLE_LAUNCH.month, PUZZLE_LAUNCH.day))
  return (((day - launch) % poolSize) + poolSize) % poolSize
}

/** Split a translation into word chips (whitespace-separated, trimmed). */
export function tokenize(translation: string): string[] {
  return translation
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
}

/** Small deterministic PRNG (mulberry32). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashString(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * Shuffle chip indices for display. Returns a permutation of
 * `0..words.length-1` that is never the solved order (unless there is only one
 * word) and is stable for the same `seedKey` (use the puzzle id + day).
 */
export function shuffledOrder(words: string[], seedKey: string): number[] {
  const n = words.length
  const identity = Array.from({ length: n }, (_, i) => i)
  if (n <= 1) return identity

  const rng = mulberry32(hashString(seedKey))
  for (let attempt = 0; attempt < 12; attempt++) {
    const order = [...identity]
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    // Reject a shuffle that leaves the answer (nearly) in order.
    const inOrder = order.every((value, position) => value === position)
    const nearlyInOrder = n > 3 && order.filter((value, position) => value === position).length >= n - 1
    if (!inOrder && !nearlyInOrder) return order
  }
  // Fallback: rotate the identity by one, which is always different for n > 1.
  return [...identity.slice(1), identity[0]]
}

/**
 * Is `placed` (chip indices in the order the reader chose) the solved ayah?
 * Compared by word text, so identical words are interchangeable ("and" here or
 * there both count).
 */
export function isSolved(words: string[], placed: number[]): boolean {
  if (placed.length !== words.length) return false
  return placed.every((chipIndex, position) => words[chipIndex] === words[position])
}

/** Order of chip indices remaining in the bank (display order minus placed). */
export function bankOrder(displayOrder: number[], placed: number[]): number[] {
  const used = new Set(placed)
  return displayOrder.filter((index) => !used.has(index))
}

/** "0:42" / "2:07" - elapsed seconds for the share card and status line. */
export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}
