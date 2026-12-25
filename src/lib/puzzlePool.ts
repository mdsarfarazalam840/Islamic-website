import { getAyahByRef } from "@/lib/quran/translations"
import { getSurah } from "@/lib/quran/surahs"
import { tokenize, type PuzzleItem } from "@/lib/puzzle"

/**
 * Build the puzzle pool from the real Quran data at build time.
 *
 * Same idea as lib/home/dailyPool.ts: the site is a static export, so ayah text
 * is resolved here on the server and handed to the client as plain props. Only
 * short ayahs (3-10 words) are kept, since a long translation is a tedious
 * puzzle rather than a fun one.
 */
const PUZZLE_PICKS: [number, number][] = [
  [1, 4], [1, 5],
  [2, 152],
  [23, 1], [23, 2], [23, 3],
  [33, 41], [36, 58],
  [55, 13],
  [74, 2], [74, 3], [74, 4],
  [87, 1], [87, 2],
  [88, 17],
  [89, 27], [89, 28], [89, 29], [89, 30],
  [90, 4], [91, 9], [91, 10],
  [93, 4], [93, 5],
  [94, 5], [94, 6],
  [95, 4],
  [96, 1], [96, 2], [96, 3], [96, 4], [96, 5],
  [97, 2], [97, 3],
  [98, 3],
  [99, 7], [99, 8],
  [102, 3],
  [104, 1],
  [106, 1], [107, 1],
  [108, 2],
  [109, 2], [109, 6],
  [110, 2], [110, 3],
  [112, 2], [112, 3], [112, 4],
]

const MIN_WORDS = 3
const MAX_WORDS = 10

export function getPuzzlePool(): PuzzleItem[] {
  const pool: PuzzleItem[] = []
  const seen = new Set<string>()

  for (const [surahNumber, ayahNumber] of PUZZLE_PICKS) {
    const key = `${surahNumber}:${ayahNumber}`
    if (seen.has(key)) continue
    const ayah = getAyahByRef(surahNumber, ayahNumber)
    const surah = getSurah(surahNumber)
    if (!ayah || !surah) continue
    const translation = (ayah.translations?.en ?? "").trim()
    if (!translation) continue
    const words = tokenize(translation)
    if (words.length < MIN_WORDS || words.length > MAX_WORDS) continue

    // Some ayahs carry a leading BOM/zero-width mark on the Arabic text.
    const arabic = ayah.arabic.replace(/^\uFEFF/, "").trim()

    seen.add(key)
    pool.push({
      id: key,
      surahNumber,
      ayahNumber,
      surahName: surah.name,
      surahNameArabic: surah.nameArabic,
      reference: `${surah.name} ${surahNumber}:${ayahNumber}`,
      arabic,
      translation,
      words,
      href: `/quran/${surahNumber}#ayah-${ayah.number}`,
    })
  }

  return pool
}
