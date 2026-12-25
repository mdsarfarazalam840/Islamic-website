/**
 * Word-by-word Quran data (scripts/fetch-word-data.ts →
 * public/data/words/surah-N.json).
 *
 * Words are fetched per surah at runtime, like the ayah translations, so a
 * reader only downloads the one surah they opened.
 */

/** One word of a verse. */
export interface WordEntry {
  /** Arabic form, Uthmani script. */
  a: string
  /** Transliteration, English letters. */
  t: string
  /** Gloss per display language. */
  g: { en: string; hi: string; ur: string }
}

/** ayah number -> words, for one surah. */
export type SurahWords = Record<number, WordEntry[]>

/** Base path helper: word data lives beside the other public JSON. */
export function wordDataPath(surah: number): string {
  return `/data/words/surah-${surah}.json`
}
