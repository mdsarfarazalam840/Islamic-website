import type { Metadata } from "next"
import Link from "next/link"
import { Puzzle, ArrowRight } from "lucide-react"
import { AyahPuzzle } from "@/components/puzzle/AyahPuzzle"
import { getPuzzlePool } from "@/lib/puzzlePool"

export const metadata: Metadata = {
  title: "Ayah Puzzle of the Day — Noor",
  description:
    "Rebuild today's Quran ayah from shuffled words. A new daily Ayah Puzzle for everyone, with a shareable result card.",
}

// Frozen at build time for the static export's first paint; the client
// component recomputes the visitor's own local day after hydration.
const BUILD_DAY = Math.floor(Date.now() / 86_400_000)

export default function PuzzlePage() {
  const pool = getPuzzlePool()

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Puzzle className="size-6 text-gold-light" aria-hidden="true" />
        <div>
          <h1 className="text-2xl font-display gold-gradient-text font-bold">Ayah Puzzle of the Day</h1>
          <p className="text-sm text-muted-foreground">
            One short ayah, its words shuffled. Put them back in order.
          </p>
        </div>
      </div>

      <AyahPuzzle pool={pool} serverDay={BUILD_DAY} />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/30 bg-card/40 p-4 text-sm">
        <p className="text-muted-foreground">
          Want the full text with translation and audio?
        </p>
        <Link
          href="/quran"
          className="inline-flex min-h-9 items-center gap-1.5 text-gold-light underline-offset-4 hover:underline"
        >
          Read the Quran
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
