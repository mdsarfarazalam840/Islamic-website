/**
 * Hifz (memorization) review scheduling.
 *
 * A spaced-repetition card per ayah, stored on this device like every other
 * reader feature (bookmarks, khatmah). The schedule is SM-2-inspired: a card
 * starts at 1 day, "good" multiplies by the ease factor, a lapse resets the
 * interval and lowers the ease.
 *
 * Pure functions only - the component layer owns React and localStorage.
 */

export const HIFZ_STORAGE_KEY = "noor-hifz-cards"

/** How a reader grades their recall after revealing a verse. */
export type HifzGrade = "again" | "hard" | "good" | "easy"

export interface HifzCard {
  /** Global ayah number (1-6236), the same id bookmarks use. */
  ayah: number
  /** Epoch ms when this card is next due. */
  due: number
  /** Current interval in days. */
  interval: number
  /** Ease factor; 2.5 is the SM-2 default. */
  ease: number
  /** Successful reviews in a row. */
  reps: number
  /** Times the card was forgotten after being learned. */
  lapses: number
  /** Epoch ms of the last review. */
  reviewed: number
  /**
   * Verse context captured when the card was added, so review works from any
   * page (not just the surah the verse lives in) and the "open in reader"
   * link goes to the right place. Absent on cards added by an older version.
   */
  surah?: number
  ayahNumber?: number
  arabic?: string
  translation?: string
}

/** Verse context captured when memorizing, shown in the review panel. */
export interface HifzVerseContext {
  surah: number
  ayahNumber: number
  arabic: string
  translation: string
}

export const DAY_MS = 86_400_000

const MIN_EASE = 1.3
const MAX_EASE = 3.0

/** A brand-new card, due immediately. */
export function newCard(
  ayah: number,
  now = Date.now(),
  context?: HifzVerseContext,
): HifzCard {
  return {
    ayah,
    due: now,
    interval: 0,
    ease: 2.5,
    reps: 0,
    lapses: 0,
    reviewed: 0,
    ...(context
      ? {
          surah: context.surah,
          ayahNumber: context.ayahNumber,
          arabic: context.arabic,
          translation: context.translation,
        }
      : {}),
  }
}

/**
 * Apply a grade to a card and return the next state.
 *
 * - again: restart at 1 day, ease drops 0.2
 * - hard:  grow by 1.2x, ease drops 0.15
 * - good:  grow by ease
 * - easy:  grow by ease * 1.3, ease rises 0.15
 *
 * The interval is capped at 365 days so a card never disappears for years.
 */
export function schedule(card: HifzCard, grade: HifzGrade, now = Date.now()): HifzCard {
  let { interval, ease, reps, lapses } = card
  const wasLearned = card.reps > 0

  switch (grade) {
    case "again":
      interval = 1
      ease = Math.max(MIN_EASE, ease - 0.2)
      reps = 0
      if (wasLearned) lapses += 1
      break
    case "hard":
      interval = Math.max(1, Math.round((interval || 1) * 1.2))
      ease = Math.max(MIN_EASE, ease - 0.15)
      reps += 1
      break
    case "good":
      interval = Math.max(1, Math.round((interval || 1) * ease))
      reps += 1
      break
    case "easy":
      interval = Math.max(1, Math.round((interval || 1) * ease * 1.3))
      ease = Math.min(MAX_EASE, ease + 0.15)
      reps += 1
      break
  }

  interval = Math.min(365, interval)
  return {
    ...card,
    interval,
    ease,
    reps,
    lapses,
    due: now + interval * DAY_MS,
    reviewed: now,
  }
}

/** Cards due at or before `now`, soonest first. */
export function dueCards(cards: Iterable<HifzCard>, now = Date.now()): HifzCard[] {
  return [...cards].filter((c) => c.due <= now).sort((a, b) => a.due - b.due)
}

/** Human "in 3 days" / "due now" label for a card. */
export function dueLabel(card: HifzCard, now = Date.now()): string {
  const diff = card.due - now
  if (diff <= 0) return "due now"
  const days = Math.ceil(diff / DAY_MS)
  return days === 1 ? "in 1 day" : `in ${days} days`
}

/** Parse the stored card map defensively; anything malformed is dropped. */
export function parseCards(raw: unknown): Record<number, HifzCard> {
  if (!raw || typeof raw !== "object") return {}
  const out: Record<number, HifzCard> = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const ayah = Number(key)
    if (!Number.isInteger(ayah) || ayah < 1) continue
    const v = value as Partial<HifzCard> | null
    if (!v || typeof v !== "object") continue
    if (typeof v.due !== "number" || typeof v.interval !== "number" || typeof v.ease !== "number") continue
    out[ayah] = {
      ayah,
      due: v.due,
      interval: v.interval,
      ease: v.ease,
      reps: typeof v.reps === "number" ? v.reps : 0,
      lapses: typeof v.lapses === "number" ? v.lapses : 0,
      reviewed: typeof v.reviewed === "number" ? v.reviewed : 0,
      ...(typeof v.surah === "number" && v.surah >= 1 && v.surah <= 114
        ? { surah: v.surah }
        : {}),
      ...(typeof v.ayahNumber === "number" && v.ayahNumber >= 1
        ? { ayahNumber: v.ayahNumber }
        : {}),
      ...(typeof v.arabic === "string" ? { arabic: v.arabic } : {}),
      ...(typeof v.translation === "string" ? { translation: v.translation } : {}),
    }
  }
  return out
}
