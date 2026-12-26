import raw from "@/data/names/names.json"

/**
 * Asma ul Husna — the 99 Names of Allah.
 *
 * The Arabic wording, transliteration and meaning for each name are stored
 * once in `src/data/names/names.json` and rendered by `/names`. Meanings are
 * trilingual (English · हिन्दी · اردو) to match the rest of the site.
 */
export interface DivineName {
  /** 1–99, in the order of the Tirmidhi narration. */
  number: number
  arabic: string
  transliteration: string
  meaning: {
    en: string
    hi: string
    ur: string
  }
}

interface RawName {
  number: number
  arabic: string
  transliteration: string
  en: string
  hi: string
  ur: string
}

export const NAMES_SOURCE = raw.source

export const DIVINE_NAMES: DivineName[] = (raw.names as RawName[]).map((n) => ({
  number: n.number,
  arabic: n.arabic,
  transliteration: n.transliteration,
  meaning: { en: n.en, hi: n.hi, ur: n.ur },
}))

export type NameLang = "en" | "hi" | "ur"

/**
 * Strip Arabic diacritics, tatweel and alef/ya variants so a reader typing
 * plain Arabic ("الرحمن") still matches the fully vocalised entry
 * ("الرَّحْمَٰن").
 */
function normalizeArabic(value: string): string {
  return value
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .toLowerCase()
}

/**
 * Filter the list by name number, Arabic, transliteration or meaning in any of
 * the three languages, so a reader can type "الرحمن", "rahman", "merciful" or
 * "दयालु" and land on the same row.
 */
export function filterNames(names: DivineName[], query: string): DivineName[] {
  const q = query.trim().toLowerCase()
  if (!q) return names
  const qArabic = normalizeArabic(q)
  return names.filter((n) => {
    if (String(n.number) === q.replace(/^#/, "")) return true
    return (
      normalizeArabic(n.arabic).includes(qArabic) ||
      n.transliteration.toLowerCase().includes(q) ||
      n.meaning.en.toLowerCase().includes(q) ||
      n.meaning.hi.includes(q) ||
      n.meaning.ur.includes(q)
    )
  })
}
