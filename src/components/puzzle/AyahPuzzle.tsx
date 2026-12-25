"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Check, Puzzle, RotateCcw, Share2, Lightbulb, BookOpen, Sparkles } from "lucide-react"
import {
  bankOrder,
  formatElapsed,
  isSolved,
  localDayNumber,
  puzzleIndexForDay,
  puzzleNumber,
  shuffledOrder,
  type PuzzleItem,
} from "@/lib/puzzle"
import { cn } from "@/lib/utils"

const STORAGE_KEY = "noor-ayah-puzzle-v1"
const LAUNCH_DAY = Math.round(new Date(2026, 11, 24).getTime() / 86_400_000)

interface SavedSolve {
  day: number
  seconds: number
}

interface AyahPuzzleProps {
  pool: PuzzleItem[]
  /** Build-time day index so the prerender hydrates cleanly; the client recomputes. */
  serverDay: number
  className?: string
}

function readSaved(): SavedSolve | null {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")
    if (raw && typeof raw.day === "number" && typeof raw.seconds === "number") return raw
  } catch {
    /* storage disabled or malformed */
  }
  return null
}

function writeSaved(solve: SavedSolve): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(solve))
  } catch {
    /* storage disabled - the solved state still shows for this visit */
  }
}

/**
 * Ayah Puzzle of the Day.
 *
 * The translation of one short ayah is split into word chips and shuffled the
 * same way for every visitor on a given day. Tap chips in order to rebuild the
 * ayah; solving shows the full verse and a shareable result card (canvas PNG
 * through the Web Share API, else downloaded - same pattern as StreakCard).
 */
export function AyahPuzzle({ pool, serverDay, className }: AyahPuzzleProps) {
  const [day, setDay] = useState(serverDay)
  const [hydrated, setHydrated] = useState(false)
  const [placed, setPlaced] = useState<number[]>([])
  const [wrong, setWrong] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [solved, setSolved] = useState<SavedSolve | null>(null)
  const [shared, setShared] = useState(false)

  // After hydration, switch to the visitor's own local day and restore today's
  // solve. Deferred through a timeout so the prerendered markup hydrates first
  // (same hydrate-then-update pattern as HijriCard).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDay(localDayNumber(new Date()))
      setHydrated(true)
      const saved = readSaved()
      if (saved) setSolved(saved)
    }, 0)
    const onFocus = () => setDay(localDayNumber(new Date()))
    window.addEventListener("focus", onFocus)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("focus", onFocus)
    }
  }, [])

  const puzzle = useMemo(() => {
    if (pool.length === 0) return null
    return pool[puzzleIndexForDay(day, pool.length)] ?? null
  }, [pool, day])

  const number = puzzleNumber(day)
  const displayOrder = useMemo(
    () => (puzzle ? shuffledOrder(puzzle.words, `${puzzle.id}:${day}`) : []),
    [puzzle, day],
  )
  const bank = useMemo(() => bankOrder(displayOrder, placed), [displayOrder, placed])

  const isTodaySolved = solved !== null && solved.day === day
  const solvedSeconds = isTodaySolved ? solved.seconds : null

  // Tick the clock once a second while it is running.
  useEffect(() => {
    if (startedAt === null || isTodaySolved) return
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000))
    }, 1000)
    return () => window.clearInterval(id)
  }, [startedAt, isTodaySolved])

  const shownElapsed = solvedSeconds ?? (startedAt === null ? 0 : elapsed)

  const resetBoard = useCallback(() => {
    setPlaced([])
    setWrong(false)
    setShowHint(false)
    setStartedAt(null)
    setElapsed(0)
  }, [])

  // A new day means a new puzzle: clear the board state during render (the
  // solve record is keyed by day, so yesterday's solve stops applying by itself).
  const [boardDay, setBoardDay] = useState(day)
  if (boardDay !== day) {
    setBoardDay(day)
    setPlaced([])
    setWrong(false)
    setShowHint(false)
    setStartedAt(null)
    setElapsed(0)
    setShared(false)
  }

  const placeChip = useCallback(
    (chipIndex: number) => {
      if (!puzzle || solvedSeconds !== null) return
      setWrong(false)
      if (startedAt === null) setStartedAt(Date.now())
      const next = [...placed, chipIndex]
      setPlaced(next)
      if (next.length === puzzle.words.length) {
        if (isSolved(puzzle.words, next)) {
          const finished = startedAt === null ? 0 : Math.floor((Date.now() - startedAt) / 1000)
          const record = { day, seconds: finished }
          setElapsed(finished)
          setSolved(record)
          writeSaved(record)
        } else {
          // Send the chips back to the bank so the reader can try the order again.
          setPlaced([])
          setWrong(true)
        }
      }
    },
    [puzzle, placed, solvedSeconds, startedAt, day],
  )

  const removeChip = useCallback((position: number) => {
    setPlaced((current) => current.filter((_, i) => i !== position))
    setWrong(false)
  }, [])

  const share = useCallback(async () => {
    if (!puzzle || solvedSeconds === null) return
    const W = 1080
    const H = 1350
    const canvas = document.createElement("canvas")
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, "#0a1628")
    bg.addColorStop(1, "#060d1a")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = "#c9a84c88"
    ctx.lineWidth = 3
    ctx.strokeRect(40, 40, W - 80, H - 80)

    ctx.textAlign = "center"
    ctx.fillStyle = "#c9a84c"
    ctx.font = "600 40px system-ui, sans-serif"
    ctx.fillText("NOOR · AYAH PUZZLE", W / 2, 150)

    ctx.fillStyle = "#f0e6c8"
    ctx.font = "bold 170px system-ui, sans-serif"
    ctx.fillText(`#${number}`, W / 2, 360)

    ctx.fillStyle = "#e8cc7a"
    ctx.font = "600 54px system-ui, sans-serif"
    ctx.fillText(`Solved in ${formatElapsed(solvedSeconds)}`, W / 2, 470)

    // Translation, wrapped
    ctx.fillStyle = "#a0a8b8"
    ctx.font = "46px system-ui, sans-serif"
    const maxW = W - 200
    const lines: string[] = []
    let line = ""
    for (const word of puzzle.words) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line)
        line = word
      } else {
        line = test
      }
    }
    if (line) lines.push(line)
    const startY = 640
    lines.slice(0, 6).forEach((l, i) => ctx.fillText(l, W / 2, startY + i * 62))

    ctx.fillStyle = "#c9a84c"
    ctx.font = "bold 46px system-ui, sans-serif"
    ctx.fillText(puzzle.reference, W / 2, H - 260)

    ctx.fillStyle = "#8a93a6"
    ctx.font = "36px system-ui, sans-serif"
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ""
    const url =
      typeof window !== "undefined" ? `${window.location.origin}${basePath}/puzzle/` : "puzzle"
    ctx.fillText("Play today's ayah", W / 2, H - 170)
    ctx.fillStyle = "#c9a84c"
    ctx.font = "600 34px system-ui, sans-serif"
    ctx.fillText(url.replace(/^https?:\/\//, ""), W / 2, H - 110)

    canvas.toBlob(async (blob) => {
      if (!blob) return
      const file = new File([blob], `ayah-puzzle-${number}.png`, { type: "image/png" })
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `Ayah Puzzle #${number}`, text: `I solved Noor's Ayah Puzzle #${number}!` })
          return
        } catch {
          /* cancelled */
        }
      }
      const objectUrl = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = objectUrl
      a.download = file.name
      a.click()
      URL.revokeObjectURL(objectUrl)
    }, "image/png")
    setShared(true)
    window.setTimeout(() => setShared(false), 2000)
  }, [puzzle, solvedSeconds, number])

  if (!puzzle) return null

  const solvedNow = solvedSeconds !== null
  // `serverDay` (build time) is an epoch day; the client replaces it with the
  // visitor's local day. Format the calendar date from the day's UTC components
  // so the label never shifts back a day in negative-offset timezones.
  const utc = new Date(day * 86_400_000)
  const dateLabel =
    day >= LAUNCH_DAY
      ? new Intl.DateTimeFormat("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
        }).format(new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate()))
      : ""

  return (
    <div className={cn("glass rounded-2xl p-6", className)} data-ayah-puzzle aria-label="Ayah puzzle of the day">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-dim">
          <Puzzle className="size-3.5" aria-hidden="true" />
          Ayah puzzle · No. {number}
        </p>
        <span className="text-xs tabular-nums text-muted-foreground/70" data-puzzle-timer>
          {hydrated ? dateLabel : ""}
          {startedAt !== null || solvedNow ? ` · ${formatElapsed(shownElapsed)}` : ""}
        </span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        {solvedNow
          ? "Solved — mashaAllah. Here is the ayah in full."
          : "The words of one ayah are shuffled below. Tap them in order to rebuild it."}
      </p>

      {/* Arabic hint */}
      {!solvedNow && (
        <div className="mt-4">
          {showHint ? (
            <p className="font-arabic text-2xl leading-[2] text-gold-light" dir="rtl" lang="ar">
              {puzzle.arabic}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="mt-1 inline-flex min-h-9 items-center gap-1.5 text-xs font-medium text-gold-light underline-offset-4 hover:underline"
            aria-expanded={showHint}
          >
            <Lightbulb className="size-3.5" aria-hidden="true" />
            {showHint ? `Hint: ${puzzle.reference}` : "Show hint"}
          </button>
        </div>
      )}

      {solvedNow ? (
        <div className="mt-5 space-y-4" data-puzzle-solved>
          <p className="font-arabic text-2xl leading-[2] text-gold-light" dir="rtl" lang="ar">
            {puzzle.arabic}
          </p>
          <p className="text-base leading-relaxed text-foreground">{puzzle.translation}</p>
          <p className="flex items-center gap-1.5 text-sm font-medium text-gold-dim">
            <Sparkles className="size-4" aria-hidden="true" />
            {puzzle.reference} · {puzzle.surahNameArabic} · solved in {formatElapsed(solvedSeconds ?? 0)}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={share}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-gold-dim/30 px-4 text-sm font-medium text-gold-light transition-colors hover:bg-gold-dim/10"
            >
              {shared ? <Check className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
              Share result
            </button>
            <Link
              href={puzzle.href}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border/40 px-4 text-sm font-medium text-muted-foreground transition-colors hover:border-gold-dim/30 hover:text-gold-light"
            >
              <BookOpen className="size-4" aria-hidden="true" />
              Read {puzzle.reference}
            </Link>
          </div>
          <p className="text-xs text-muted-foreground/70">
            A new ayah arrives at midnight. Share your card and challenge a friend.
          </p>
        </div>
      ) : (
        <>
          {/* Answer slots */}
          <div
            className={cn(
              "mt-5 flex min-h-16 flex-wrap items-center gap-2 rounded-xl border p-3 transition-colors",
              wrong ? "border-rose-400/50 bg-rose-400/5" : "border-gold-dim/25 bg-gold-dim/5",
            )}
            data-puzzle-answer
            aria-live="polite"
          >
            {placed.length === 0 && (
              <p className="text-sm text-muted-foreground/70">Your rebuilt ayah appears here…</p>
            )}
            {placed.map((chipIndex, position) => (
              <button
                key={`${chipIndex}-${position}`}
                type="button"
                onClick={() => removeChip(position)}
                className="min-h-10 rounded-lg border border-gold-dim/40 bg-gold-dim/15 px-3 text-sm font-medium text-gold-light transition-colors hover:border-rose-400/50 hover:bg-rose-400/10"
                aria-label={`Remove "${puzzle.words[chipIndex]}" (position ${position + 1})`}
              >
                {puzzle.words[chipIndex]}
              </button>
            ))}
          </div>

          {wrong && (
            <p className="mt-3 text-sm text-rose-300" role="status">
              Not quite — that is not the order of the ayah. The words are back in the bank; try again.
            </p>
          )}

          {/* Word bank */}
          <div className="mt-5 flex flex-wrap items-center gap-2" data-puzzle-bank>
            {bank.map((chipIndex) => (
              <button
                key={chipIndex}
                type="button"
                onClick={() => placeChip(chipIndex)}
                className="min-h-10 rounded-lg border border-border/50 bg-card/60 px-3 text-sm text-foreground transition-colors hover:border-gold-dim/50 hover:bg-gold-dim/10 hover:text-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {puzzle.words[chipIndex]}
              </button>
            ))}
            {bank.length === 0 && (
              <p className="text-xs text-muted-foreground/70">All words placed.</p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground/70">
              {placed.length}/{puzzle.words.length} words placed
            </p>
            <button
              type="button"
              onClick={resetBoard}
              disabled={placed.length === 0 && startedAt === null}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs text-muted-foreground underline-offset-4 hover:text-gold-light hover:underline disabled:opacity-40"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </>
      )}
    </div>
  )
}
