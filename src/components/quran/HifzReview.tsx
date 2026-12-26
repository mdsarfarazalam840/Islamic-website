"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Eye, RotateCcw, Sparkles, X } from "lucide-react"
import { useHifz } from "@/hooks/useHifz"
import { dueLabel, type HifzCard, type HifzGrade } from "@/lib/hifz"
import { cn } from "@/lib/utils"
import { getAllSurahs } from "@/lib/quran/surahs"
import type { Surah } from "@/types"

const GRADES: { grade: HifzGrade; label: string; className: string }[] = [
  { grade: "again", label: "Again", className: "border-red-500/30 text-red-300 hover:bg-red-500/10" },
  { grade: "hard", label: "Hard", className: "border-amber-500/30 text-amber-300 hover:bg-amber-500/10" },
  { grade: "good", label: "Good", className: "border-emerald/30 text-emerald hover:bg-emerald/10" },
  { grade: "easy", label: "Easy", className: "border-gold-dim/30 text-gold-light hover:bg-gold-dim/10" },
]

function locationOf(card: HifzCard, surahs: Surah[]): string {
  const surah = card.surah ? surahs.find((s) => s.number === card.surah) : undefined
  return surah ? `${surah.name} · Ayah ${card.ayahNumber}` : `Ayah ${card.ayah}`
}

/**
 * Daily review queue: every due verse is listed, blurred until the reader
 * tries to recall it, then graded to schedule the next review. Stored on this
 * device; nothing is sent anywhere.
 *
 * The verse text comes from the card itself (captured when it was memorized),
 * so review works on any page, not just the surah the verse lives in.
 */
export function HifzReview({ className }: { className?: string }) {
  const { due, cards, grade, remove } = useHifz()
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set())
  const [sessionDone, setSessionDone] = useState(0)
  const [showUpcoming, setShowUpcoming] = useState(false)

  const surahs = useMemo(() => getAllSurahs(), [])
  const total = Object.keys(cards).length
  const dueSet = useMemo(() => new Set(due.map((c) => c.ayah)), [due])
  const upcoming = useMemo(
    () =>
      Object.values(cards)
        .filter((c) => !dueSet.has(c.ayah))
        .sort((a, b) => a.due - b.due),
    [cards, dueSet],
  )

  if (total === 0) {
    return (
      <div className={cn("rounded-xl border border-gold-dim/15 bg-card/50 p-5 text-sm text-muted-foreground", className)}>
        <p className="flex items-center gap-2 text-gold-light">
          <Sparkles className="size-4" /> Hifz mode
        </p>
        <p className="mt-2">
          Tap the <span className="text-foreground">memorize</span> button (sparkle icon) on any
          ayah to add it to your review queue. Cards come back on a spaced schedule - the better
          you recall a verse, the longer until you see it again.
        </p>
      </div>
    )
  }

  const reveal = (ayah: number) => setRevealed((prev) => new Set(prev).add(ayah))
  const hide = (ayah: number) =>
    setRevealed((prev) => {
      const next = new Set(prev)
      next.delete(ayah)
      return next
    })
  const onGrade = (ayah: number, g: HifzGrade) => {
    grade(ayah, g)
    hide(ayah)
    setSessionDone((n) => n + 1)
  }

  return (
    <div className={cn("rounded-xl border border-gold-dim/20 bg-card/50 p-4 sm:p-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gold-light">
          <Sparkles className="size-3.5" /> Hifz review
        </p>
        <span className="text-xs text-muted-foreground">
          {due.length} due · {total} total
        </span>
      </div>

      {due.length === 0 ? (
        <div className="mt-3 rounded-lg border border-emerald/20 bg-emerald/5 p-3 text-sm">
          <p className="flex items-center gap-2 font-medium text-emerald">
            <Sparkles className="size-4" /> All caught up
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {sessionDone > 0
              ? `${sessionDone} ${sessionDone === 1 ? "verse" : "verses"} reviewed this session.`
              : "Nothing due right now."}{" "}
            {total} {total === 1 ? "verse is" : "verses are"} in your Hifz collection.
          </p>
        </div>
      ) : (
        <ul className="mt-3 flex max-h-[30rem] flex-col gap-2 overflow-y-auto pr-1" aria-label="Due for review">
          {due.map((card, index) => {
            const isRevealed = revealed.has(card.ayah)
            const location = locationOf(card, surahs)
            return (
              <li
                key={card.ayah}
                className="rounded-lg border border-gold-dim/15 bg-space-deep/40 p-3"
                data-hifz-card={card.ayah}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-[11px] font-medium text-gold-light">
                    <span className="tabular-nums text-muted-foreground">{index + 1}/{due.length}</span>{" "}
                    {location}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      remove(card.ayah)
                      hide(card.ayah)
                    }}
                    className="shrink-0 rounded p-1 text-muted-foreground/60 transition-colors hover:bg-red-500/10 hover:text-red-300"
                    aria-label={`Remove ${location} from Hifz`}
                    title="Remove from Hifz"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>

                <p
                  className={cn(
                    "mt-2 text-right font-arabic text-lg leading-[2] text-foreground transition-all duration-300",
                    !isRevealed && "select-none blur-md",
                  )}
                  dir="rtl"
                  lang="ar"
                >
                  {card.arabic ?? "Verse text not stored for this card"}
                </p>
                <p
                  className={cn(
                    "mt-1 text-xs text-muted-foreground transition-all duration-300",
                    !isRevealed && "select-none blur-sm",
                  )}
                >
                  {card.translation}
                </p>

                {!isRevealed ? (
                  <button
                    type="button"
                    onClick={() => reveal(card.ayah)}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-gold-dim/30 px-3 py-1.5 text-xs text-gold-light transition-colors hover:bg-gold-dim/10"
                  >
                    <Eye className="size-3.5" /> Reveal
                  </button>
                ) : (
                  <>
                    <div className="mt-3 grid grid-cols-4 gap-1.5">
                      {GRADES.map(({ grade: g, label, className: c }) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => onGrade(card.ayah, g)}
                          className={cn(
                            "rounded-md border px-1 py-1.5 text-[11px] font-medium transition-colors",
                            c,
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground/60">
                      <RotateCcw className="size-3" /> Graded honestly, the schedule does the rest.
                    </p>
                  </>
                )}

                <Link
                  href={`/quran/${card.surah ?? 1}/#ayah-${card.ayah}`}
                  className="mt-2 block text-center text-[10px] text-muted-foreground/70 underline-offset-4 hover:text-gold-light hover:underline"
                >
                  Open in reader
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {upcoming.length > 0 && (
        <div className="mt-3 border-t border-gold-dim/10 pt-3">
          <button
            type="button"
            onClick={() => setShowUpcoming(!showUpcoming)}
            aria-expanded={showUpcoming}
            className="flex w-full items-center justify-between text-xs text-muted-foreground transition-colors hover:text-gold-light"
          >
            <span>Upcoming · {upcoming.length}</span>
            <span aria-hidden>{showUpcoming ? "Hide" : "Show"}</span>
          </button>
          {showUpcoming && (
            <ul className="mt-2 flex flex-col gap-1">
              {upcoming.map((card) => {
                const location = locationOf(card, surahs)
                return (
                  <li
                    key={card.ayah}
                    className="flex items-center justify-between gap-2 rounded-md px-1.5 py-1 text-[11px] text-muted-foreground"
                  >
                    <span className="min-w-0 truncate">
                      {location}
                      <span className="ml-1.5 text-gold-dim/80">{dueLabel(card)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(card.ayah)}
                      className="shrink-0 rounded p-1 text-muted-foreground/60 transition-colors hover:bg-red-500/10 hover:text-red-300"
                      aria-label={`Remove ${location} from Hifz`}
                      title="Remove from Hifz"
                    >
                      <X className="size-3" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
