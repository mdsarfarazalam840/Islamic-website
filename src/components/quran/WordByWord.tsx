"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { dataLang, displayText } from "@/lib/lang"
import type { DisplayLang, WordEntry } from "@/types"

interface WordByWordProps {
  words: WordEntry[]
  translationLang: DisplayLang
  /** Rendered at the end of the verse, after the last word. */
  ayahNumber: number
  className?: string
}

/** Best gloss for the reader's language, falling back to English. */
function glossFor(word: WordEntry, lang: DisplayLang): string {
  const key = dataLang(lang)
  return word.g[key] || word.g.en
}

/**
 * Tappable Arabic words with a meaning popover.
 *
 * Tapping a word opens one sheet showing its Arabic form, transliteration, and
 * gloss in every language that has one, so a reader can compare. Pure client
 * state: no data is fetched here beyond the surah file the parent loaded.
 */
export function WordByWord({ words, translationLang, ayahNumber, className }: WordByWordProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const active = selected !== null ? words[selected] : null

  return (
    <div className={cn("relative", className)}>
      <p className="flex flex-wrap justify-end gap-x-1.5 gap-y-2 font-arabic text-foreground leading-[2.2]" dir="rtl" lang="ar">
        {words.map((word, i) => (
          <button
            key={i}
            type="button"
            data-word={i}
            onClick={() => setSelected(selected === i ? null : i)}
            className={cn(
              "rounded-md px-1 -mx-1 transition-colors duration-150 outline-none",
              "hover:bg-gold-dim/15 focus-visible:bg-gold-dim/15 focus-visible:ring-2 focus-visible:ring-gold-dim/40",
              selected === i && "bg-gold-dim/20 ring-1 ring-gold-dim/40",
            )}
            aria-label={`${word.a} — ${glossFor(word, translationLang)}`}
            aria-expanded={selected === i}
          >
            {word.a}
          </button>
        ))}
        <span className="text-gold-dim/60 text-lg mr-2">﴿{ayahNumber}﴾</span>
      </p>

      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div
              className="mt-2 rounded-lg border border-gold-dim/25 bg-space-deep/80 p-3"
              role="dialog"
              aria-label="Word meaning"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-arabic text-xl text-gold-light" dir="rtl" lang="ar">
                      {active.a}
                    </span>
                    {active.t && (
                      <span className="text-xs italic text-muted-foreground">{active.t}</span>
                    )}
                  </p>
                  <dl className="mt-2 grid grid-cols-1 gap-1 text-sm sm:grid-cols-3">
                    {(
                      [
                        ["en", "English", "ltr"],
                        ["hi", "हिन्दी", "ltr"],
                        ["ur", "اردو", "rtl"],
                      ] as const
                    )
                      .filter(([key]) => active.g[key])
                      .map(([key, label, dir]) => (
                        <div key={key} className="flex gap-2">
                          <dt className="shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground/60 leading-6">
                            {label}
                          </dt>
                          <dd
                            dir={dir}
                            className={cn(
                              "text-foreground leading-6",
                              key === translationLang && "text-gold-light",
                            )}
                          >
                            {key === "hi" && translationLang === "hi-Latn"
                              ? displayText(active.g.hi, translationLang)
                              : active.g[key]}
                          </dd>
                        </div>
                      ))}
                  </dl>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-gold-dim/10 hover:text-gold-light"
                  aria-label="Close word meaning"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
