"use client"

import { useEffect, useState } from "react"
import { assetPath } from "@/lib/utils"
import type { SurahWords } from "@/types"

/**
 * Load one surah's word-by-word data on demand.
 *
 * Fetched per surah rather than bundled: the full word dataset is several MB,
 * while one surah is a few KB to a few hundred KB. Cached in a module-level map
 * so switching juz back and forth in the reader never refetches.
 */
const cache = new Map<number, SurahWords>()

export function useSurahWords(surah: number | null): SurahWords | null {
  // Only the asynchronously fetched result lives in state; a surah already in
  // the module cache is read straight during render, so a revisit needs no
  // effect pass at all.
  const [loaded, setLoaded] = useState<{ surah: number; words: SurahWords } | null>(null)

  useEffect(() => {
    if (surah === null || cache.has(surah)) return
    let cancelled = false
    fetch(assetPath(`/data/words/surah-${surah}.json`))
      .then((res) => (res.ok ? (res.json() as Promise<SurahWords>) : null))
      .then((data) => {
        if (!data) return
        cache.set(surah, data)
        if (!cancelled) setLoaded({ surah, words: data })
      })
      .catch(() => {
        /* word data is an enhancement; the ayah text still renders */
      })
    return () => {
      cancelled = true
    }
  }, [surah])

  if (surah === null) return null
  const cached = cache.get(surah)
  if (cached) return cached
  return loaded?.surah === surah ? loaded.words : null
}
