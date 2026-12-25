/**
 * Fetches word-by-word data for the whole Quran and writes one JSON file per
 * surah to public/data/words/.
 *
 * Source: api.quran.com v4 (the word-by-word dataset behind quran.com). Each
 * word carries its Arabic text, transliteration, and a gloss in English, Hindi
 * and Urdu, so the reader can offer a meaning popover in the language the
 * visitor picked. Verse-end markers are dropped - the reader renders its own
 * ayah numbers.
 *
 * Usage: npm run fetch:words          (skips surahs already on disk)
 *        npm run fetch:words -- --force
 *
 * The API returns one gloss per word for the requested language, so three
 * passes are made (en, hi, ur) and merged by word position.
 */

import fs from "node:fs"
import path from "node:path"

const API_BASE = "https://api.quran.com/api/v4"
const OUTPUT_DIR = path.resolve("public/data/words")
const PER_PAGE = 50
const LANGS = ["en", "hi", "ur"] as const
const FORCE = process.argv.includes("--force")

interface ApiWord {
  position: number
  char_type_name: string
  text_uthmani?: string
  translation?: { text?: string }
  transliteration?: { text?: string | null }
}

interface ApiVerse {
  verse_key: string
  words: ApiWord[]
}

interface ApiVersesResponse {
  verses: ApiVerse[]
  pagination: { next_page: number | null; total_pages: number }
}

/** One word as written to disk. */
export interface WordEntry {
  /** Arabic form, Uthmani script. */
  a: string
  /** Transliteration, English letters. */
  t: string
  /** Gloss per display language. */
  g: { en: string; hi: string; ur: string }
}

/** ayah number -> words, for one surah. */
type SurahWords = Record<string, WordEntry[]>

async function fetchJson<T>(url: string, attempt = 0): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) {
    if (attempt < 4) {
      const wait = 1500 * (attempt + 1)
      console.warn(`  ⚠ ${res.status} - retrying in ${wait}ms`)
      await new Promise((r) => setTimeout(r, wait))
      return fetchJson<T>(url, attempt + 1)
    }
    throw new Error(`Failed to fetch ${url}: ${res.status}`)
  }
  return res.json() as Promise<T>
}

/** Fetch one surah in one language: ayah -> words (end markers excluded). */
async function fetchSurahLang(surah: number, lang: string): Promise<SurahWords> {
  const result: SurahWords = {}
  let page = 1
  let totalPages = 1
  do {
    const params = new URLSearchParams({
      words: "true",
      per_page: String(PER_PAGE),
      page: String(page),
      word_fields: "text_uthmani,transliteration",
      language: lang,
    })
    const data = await fetchJson<ApiVersesResponse>(
      `${API_BASE}/verses/by_chapter/${surah}?${params.toString()}`,
    )
    for (const verse of data.verses) {
      const ayah = Number(verse.verse_key.split(":")[1])
      const words: WordEntry[] = []
      for (const word of verse.words) {
        if (word.char_type_name !== "word") continue
        const arabic = (word.text_uthmani ?? "").trim()
        if (!arabic) continue
        const gloss = word.translation?.text?.trim() ?? ""
        words.push({
          a: arabic,
          t: word.transliteration?.text?.trim() ?? "",
          // Only this pass's language is filled in; the others stay empty and
          // are merged by position afterwards.
          g: {
            en: lang === "en" ? gloss : "",
            hi: lang === "hi" ? gloss : "",
            ur: lang === "ur" ? gloss : "",
          },
        })
      }
      if (words.length > 0) result[ayah] = words
    }
    totalPages = data.pagination.total_pages
    page += 1
  } while (page <= totalPages)
  return result
}

async function main() {
  console.log("=== Word-by-word Fetcher ===\n")
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true })

  let written = 0
  for (let surah = 1; surah <= 114; surah++) {
    const file = path.join(OUTPUT_DIR, `surah-${surah}.json`)
    if (!FORCE && fs.existsSync(file)) continue

    const perLang: Record<string, SurahWords> = {}
    for (const lang of LANGS) perLang[lang] = await fetchSurahLang(surah, lang)

    const merged: SurahWords = {}
    for (const [ayah, base] of Object.entries(perLang.en)) {
      merged[ayah] = base.map((word, i) => ({
        a: word.a,
        t: word.t,
        g: {
          en: word.g.en,
          hi: perLang.hi[ayah]?.[i]?.g.hi || "",
          ur: perLang.ur[ayah]?.[i]?.g.ur || "",
        },
      }))
    }

    fs.writeFileSync(file, JSON.stringify(merged))
    written += 1
    if (written % 10 === 0) console.log(`  ✓ ${written} surahs written`)
  }
  console.log(`\n✓ Done - ${written} surah files in ${OUTPUT_DIR}`)
}

void main()
