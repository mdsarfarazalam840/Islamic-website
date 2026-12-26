"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { registerScrollTilt } from "./scrollTilt"

/** Degrees of rotation at the card's edge on hover. Kept small so text stays legible. */
const MAX_TILT = 12
/** How far the card lifts off the page on hover, in px. */
const LIFT = 6

interface Name3DCardProps {
  /** Anchor id — `name-{number}`, so bookmarks and search can deep-link. */
  id: string
  children: ReactNode
}

/**
 * One name card with two 3D layers:
 *
 * 1. Scroll tilt (outer `.name-tile` / `.name-tilt`) — the card tilts, rolls and
 *    blurs in 3D as it moves past the viewport focus line, and plays back in
 *    reverse when scrolling up. Adapted from Componentry's Scroll Tilted Grid
 *    (MIT); see scrollTilt.ts.
 * 2. Pointer tilt (inner `.name-card-3d`) — the card leans toward the cursor
 *    with a gold glare and floating text layers (Skiper UI's 3D hover card
 *    pattern).
 *
 * Pointer moves and scroll frames write straight to the element's transform
 * (no React re-render), so a page of 99 cards stays smooth. Both effects are
 * skipped on reduced-motion; the pointer tilt is also skipped on touch.
 */
export function Name3DCard({ id, children }: Name3DCardProps) {
  const tileRef = useRef<HTMLLIElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const frame = useRef<number | null>(null)
  const state = useRef({ rx: 0, ry: 0, gx: 50, gy: 50, hover: false })
  const canTilt = useRef(false)

  // Scroll-driven 3D tilt.
  useEffect(() => {
    const tile = tileRef.current
    if (!tile) return
    return registerScrollTilt(tile)
  }, [])

  // Pointer tilt setup.
  useEffect(() => {
    const hoverable = window.matchMedia("(hover: hover) and (pointer: fine)")
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const refresh = () => {
      canTilt.current = hoverable.matches && !reduceMotion.matches
      if (!canTilt.current) {
        const el = cardRef.current
        if (el) {
          el.style.transform = ""
          el.style.setProperty("--glare-x", "50%")
          el.style.setProperty("--glare-y", "50%")
        }
      }
    }
    refresh()
    hoverable.addEventListener("change", refresh)
    reduceMotion.addEventListener("change", refresh)
    return () => {
      hoverable.removeEventListener("change", refresh)
      reduceMotion.removeEventListener("change", refresh)
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    }
  }, [])

  const apply = () => {
    frame.current = null
    const el = cardRef.current
    if (!el) return
    const s = state.current
    el.style.transform = s.hover
      ? `perspective(1000px) rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) translateY(-${LIFT}px) scale(1.015)`
      : "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)"
    el.style.setProperty("--glare-x", `${s.gx.toFixed(1)}%`)
    el.style.setProperty("--glare-y", `${s.gy.toFixed(1)}%`)
  }

  const schedule = () => {
    if (frame.current === null) frame.current = requestAnimationFrame(apply)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canTilt.current) return
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const s = state.current
    s.hover = true
    s.rx = (0.5 - py) * MAX_TILT * 2
    s.ry = (px - 0.5) * MAX_TILT * 2
    s.gx = px * 100
    s.gy = py * 100
    schedule()
  }

  const reset = () => {
    if (!canTilt.current) return
    const s = state.current
    s.hover = false
    s.rx = 0
    s.ry = 0
    s.gx = 50
    s.gy = 50
    schedule()
  }

  return (
    <li ref={tileRef} id={id} className="name-tile scroll-mt-24">
      <div className="name-tilt">
        <div
          ref={cardRef}
          className="name-card-3d group flex h-full items-start gap-3 rounded-2xl border border-gold-dim/15 bg-card/40 p-4 hover:border-gold-dim/40 hover:bg-card/60"
          onPointerMove={onPointerMove}
          onPointerLeave={reset}
          onPointerCancel={reset}
        >
          {children}
        </div>
      </div>
    </li>
  )
}
