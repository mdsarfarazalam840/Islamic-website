"use client"

import { useMemo, useState } from "react"
import { Search, Sparkles, X } from "lucide-react"
import { BookmarkButton } from "@/components/shared/BookmarkButton"
import { DIVINE_NAMES, NAMES_SOURCE, filterNames, type NameLang } from "@/lib/names"
import { cn } from "@/lib/utils"
import { Name3DCard } from "./Name3DCard"

const LANGS: { id: NameLang; label: string; dir: "ltr" | "rtl" }[] = [
  { id: "en", label: "English", dir: "ltr" },
  { id: "hi", label: "हिन्दी", dir: "ltr" },
  { id: "ur", label: "اردو", dir: "rtl" },
]

/**
 * The 99 Names of Allah. All 99 are prerendered; the search box and language
 * switch only narrow or re-label what is already on the page, so a reader can
 * find a name in Arabic, transliteration or any of the three meanings.
 */
export function NamesClient() {
  const [query, setQuery] = useState("")
  const [lang, setLang] = useState<NameLang>("en")

  const results = useMemo(() => filterNames(DIVINE_NAMES, query), [query])
  const activeLang = LANGS.find((l) => l.id === lang) ?? LANGS[0]

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, number or meaning…"
            aria-label="Search the 99 names"
            className="w-full rounded-xl border border-gold-dim/20 bg-space-mid/20 py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-gold-dim/50 focus:outline-none focus:ring-2 focus:ring-gold-dim/30"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-gold-light"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Meaning language"
          className="flex items-center gap-1 self-start rounded-xl border border-gold-dim/15 bg-space-mid/20 p-1"
        >
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLang(l.id)}
              aria-pressed={lang === l.id}
              lang={l.id}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                lang === l.id
                  ? "bg-gold-dim/20 text-gold-light"
                  : "text-muted-foreground hover:text-gold-light",
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        {results.length === DIVINE_NAMES.length
          ? `All ${DIVINE_NAMES.length} names`
          : `${results.length} of ${DIVINE_NAMES.length} names`}
        {" · "}
        Narrated in {NAMES_SOURCE}
      </p>

      {/* Names */}
      {results.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          No name matches “{query}”. Try a number, a name, or a meaning.
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-3 overflow-x-clip sm:grid-cols-2 lg:grid-cols-3">
          {results.map((name) => (
            <Name3DCard key={name.number} id={`name-${name.number}`}>
              <span
                aria-hidden="true"
                className="name-layer-number flex size-8 shrink-0 items-center justify-center rounded-lg border border-gold-dim/20 bg-gold-dim/10 text-xs font-semibold text-gold-light"
              >
                {name.number}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className="name-layer-arabic font-arabic text-2xl leading-[1.9] text-gold-light"
                  dir="rtl"
                  lang="ar"
                >
                  {name.arabic}
                </p>
                <p className="name-layer-text mt-1 text-sm font-medium text-foreground">
                  {name.transliteration}
                </p>
                <p
                  className={cn(
                    "name-layer-text mt-1 text-sm text-muted-foreground",
                    lang === "ur" && "font-arabic text-right text-base",
                  )}
                  lang={lang}
                  dir={activeLang.dir}
                >
                  {name.meaning[lang]}
                </p>
              </div>

              <div className="name-layer-action shrink-0">
                <BookmarkButton
                  type="name"
                  id={`name-${name.number}`}
                  reference={`${name.number}. ${name.transliteration}`}
                  text={name.meaning.en}
                  href={`/names#name-${name.number}`}
                />
              </div>
            </Name3DCard>
          ))}
        </ul>
      )}

      {/* Provenance note */}
      <aside className="mt-10 flex gap-3 rounded-2xl border border-gold-dim/15 bg-gold-dim/5 p-4 text-sm text-muted-foreground">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-gold-light" aria-hidden="true" />
        <p className="leading-relaxed">
          The names themselves are drawn from the Qur’an and the Sunnah. This
          enumeration follows the narration of {NAMES_SOURCE}. The meanings are
          brief English, Hindi and Urdu renderings to aid understanding —
          scholarly commentaries explain each name in greater depth.
        </p>
      </aside>

      <p className="mt-4 text-center text-[11px] text-muted-foreground/60">
        3D card tilt inspired by{" "}
        <a
          href="https://skiper-ui.com"
          className="underline decoration-dotted underline-offset-2 hover:text-gold-light"
          target="_blank"
          rel="noreferrer"
        >
          Skiper UI
        </a>{" · "}scroll tilt adapted from{" "}
        <a
          href="https://componentry.dev/docs/components/scroll-tilted-grid"
          className="underline decoration-dotted underline-offset-2 hover:text-gold-light"
          target="_blank"
          rel="noreferrer"
        >
          Componentry (MIT)
        </a>
      </p>
    </div>
  )
}
