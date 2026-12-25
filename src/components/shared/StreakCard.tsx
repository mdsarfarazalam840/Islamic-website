"use client"

import { useCallback, useState } from "react"
import { Check, Flame, Share2 } from "lucide-react"
import { useStreak } from "@/hooks/useStreak"
import { milestone } from "@/lib/streak"
import { cn } from "@/lib/utils"

const numbers = new Intl.NumberFormat("en-US")

/**
 * "N-day streak" badge with a one-tap share card.
 *
 * The card is drawn on a canvas and shared as a PNG through the Web Share API
 * when the browser allows files, else downloaded - the same pattern as the
 * ayah share image. Renders nothing before the first day of reading, so a new
 * visitor sees no zero.
 */
export function StreakCard({ className }: { className?: string }) {
  const { streak, best, todayRead } = useStreak()
  const [shared, setShared] = useState(false)

  const share = useCallback(async () => {
    const W = 1080, H = 1080
    const canvas = document.createElement("canvas")
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext("2d")!
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, "#0a1628")
    bg.addColorStop(1, "#060d1a")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = "#c9a84c88"
    ctx.lineWidth = 3
    ctx.strokeRect(40, 40, W - 80, H - 80)

    ctx.textAlign = "center"
    ctx.fillStyle = "#f0e6c8"
    ctx.font = `bold 220px system-ui, sans-serif`
    ctx.fillText(String(streak), W / 2, 500)
    ctx.fillStyle = "#c9a84c"
    ctx.font = `bold 64px system-ui, sans-serif`
    ctx.fillText(streak === 1 ? "day reading" : "days reading", W / 2, 600)
    const mark = milestone(streak)
    if (mark) {
      ctx.fillStyle = "#e8cc7a"
      ctx.font = `600 44px system-ui, sans-serif`
      ctx.fillText(`${mark}-day milestone · الحمد لله`, W / 2, 700)
    }
    ctx.fillStyle = "#a0a8b8"
    ctx.font = `40px system-ui, sans-serif`
    ctx.fillText(`Best: ${best} ${best === 1 ? "day" : "days"}`, W / 2, 800)
    ctx.fillStyle = "#c9a84c"
    ctx.font = `bold 36px system-ui, sans-serif`
    ctx.fillText("Noor · Quran & Hadith", W / 2, 960)

    canvas.toBlob(async (blob) => {
      if (!blob) return
      const file = new File([blob], "noor-streak.png", { type: "image/png" })
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: "My Quran reading streak" }); return } catch { /* cancelled */ }
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url; a.download = file.name; a.click()
      URL.revokeObjectURL(url)
    }, "image/png")
    setShared(true)
    setTimeout(() => setShared(false), 2000)
  }, [streak, best])

  if (streak === 0 && best === 0) return null

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-xl border border-gold-dim/15 bg-card/50 p-4",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-lg",
            todayRead ? "bg-gold-dim/20 text-gold-light" : "bg-space-mid/40 text-muted-foreground",
          )}
        >
          <Flame className="size-4" />
        </span>
        <div>
          <p className="text-sm font-medium text-foreground tabular-nums">
            {numbers.format(streak)}-{streak === 1 ? "day" : "day"} streak
          </p>
          <p className="text-xs text-muted-foreground">
            {todayRead ? "Read today — barakallahu feek" : "Read any ayah to keep it alive"}
            {best > streak ? ` · best ${best}` : ""}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={share}
        className="flex min-h-9 items-center gap-1.5 rounded-lg border border-gold-dim/25 px-3 text-xs text-gold-light transition-colors hover:bg-gold-dim/10"
        aria-label="Share streak card"
      >
        {shared ? <Check className="size-3.5" /> : <Share2 className="size-3.5" />}
        Share
      </button>
    </div>
  )
}
