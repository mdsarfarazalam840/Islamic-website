"use client"

import { useEffect, useMemo, useState } from "react"
import { CalendarDays, MoonStar } from "lucide-react"
import {
  HIJRI_MONTHS,
  HIJRI_MONTHS_ARABIC,
  bestHijri,
  daysUntilHijriDate,
} from "@/lib/hijri"
import { cn } from "@/lib/utils"

/** Key Islamic dates, in Hijri month/day. */
const KEY_DATES: { month: number; day: number; name: string; note: string }[] = [
  { month: 1, day: 1, name: "Islamic New Year", note: "1 Muharram" },
  { month: 1, day: 10, name: "Day of Ashura", note: "10 Muharram" },
  { month: 3, day: 12, name: "Mawlid", note: "12 Rabi' al-Awwal" },
  { month: 7, day: 27, name: "Isra and Mi'raj", note: "27 Rajab" },
  { month: 8, day: 15, name: "Mid-Sha'ban", note: "15 Sha'ban" },
  { month: 9, day: 1, name: "Ramadan begins", note: "1 Ramadan" },
  { month: 9, day: 27, name: "Laylat al-Qadr (likely)", note: "27 Ramadan" },
  { month: 10, day: 1, name: "Eid al-Fitr", note: "1 Shawwal" },
  { month: 12, day: 9, name: "Day of Arafah", note: "9 Dhu al-Hijjah" },
  { month: 12, day: 10, name: "Eid al-Adha", note: "10 Dhu al-Hijjah" },
]

function formatGregorian(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date)
}

/**
 * Today's Hijri date plus the countdown to the next key Islamic dates.
 *
 * Hijri dates come from the browser's Umm al-Qura calendar when available and
 * fall back to the tabular calculation, so moon-sighting differences of one day
 * are possible - the note says so.
 */
export function HijriCard({ className }: { className?: string }) {
  const [expanded, setExpanded] = useState(false)
  // The page is a static export: the prerendered HTML was produced at build
  // time, so the visitor's own date is only read after hydration (same
  // hydrate-then-update pattern as PrayerDashboard).
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(new Date()), 0)
    return () => window.clearTimeout(timer)
  }, [])

  const hijri = useMemo(() => (now ? bestHijri(now) : null), [now])
  const upcoming = useMemo(
    () =>
      now
        ? KEY_DATES.map((d) => ({ ...d, days: daysUntilHijriDate(d.month, d.day, now) })).sort(
            (a, b) => a.days - b.days,
          )
        : [],
    [now],
  )
  const next = upcoming[0]
  const shown = expanded ? upcoming : upcoming.slice(0, 3)

  return (
    <div
      className={cn("glass rounded-2xl p-6", className)}
      data-hijri-card
      aria-label="Hijri date"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-dim">
          <MoonStar className="size-3.5" aria-hidden="true" />
          Hijri date
        </p>
        <span className="text-xs text-muted-foreground/70">Umm al-Qura</span>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <p className="font-display text-2xl font-semibold text-gold-light" data-hijri-date>
            {hijri ? `${hijri.day} ${HIJRI_MONTHS[hijri.month - 1]} ${hijri.year}` : "—"}
          </p>
          <p className="mt-1 font-arabic text-lg text-gold-dim/80" dir="rtl" lang="ar">
            {hijri ? `${hijri.day} ${HIJRI_MONTHS_ARABIC[hijri.month - 1]} ${hijri.year} هـ` : ""}
          </p>
        </div>
        <p className="text-right text-xs text-muted-foreground">
          {now ? formatGregorian(now) : ""}
        </p>
      </div>

      {next && (
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-gold-dim/20 bg-gold-dim/5 p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-gold-dim/15 text-gold-light">
            <CalendarDays className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">{next.name}</p>
            <p className="text-xs text-muted-foreground">
              {next.days === 0
                ? "Today"
                : next.days === 1
                  ? "Tomorrow"
                  : `In ${next.days} days`}{" "}
              · {next.note}
            </p>
          </div>
        </div>
      )}

      <ul className="mt-4 space-y-2">
        {shown.map((item) => (
          <li
            key={`${item.month}-${item.day}`}
            className="flex items-center justify-between gap-3 rounded-lg border border-border/40 px-3 py-2 text-sm"
            data-hijri-event={item.name}
          >
            <span className="min-w-0 truncate text-foreground">{item.name}</span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {item.days === 0 ? "Today" : item.days === 1 ? "Tomorrow" : `${item.days} days`}
            </span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="mt-4 min-h-9 text-xs font-medium text-gold-light underline-offset-4 hover:underline"
        aria-expanded={expanded}
      >
        {expanded ? "Show fewer dates" : `Show all ${upcoming.length} dates`}
      </button>

      <p className="mt-2 text-[11px] leading-5 text-muted-foreground/70">
        Hijri dates follow the Umm al-Qura calendar and may differ by a day from local
        moon-sighting announcements.
      </p>
    </div>
  )
}
