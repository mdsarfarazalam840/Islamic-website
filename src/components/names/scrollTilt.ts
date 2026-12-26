"use client"

/**
 * Scroll-driven 3D tilt for the 99 Names grid.
 *
 * Adapted from Componentry's "Scroll Tilted Grid" (MIT, © Harsh Jadhav —
 * https://componentry.dev/docs/components/scroll-tilted-grid). Every tile is
 * measured against the viewport on scroll and transformed in 3D: it tilts back
 * (rotateX), drifts slightly out of the row and blurs as it leaves the centre
 * of the screen, then resolves sharp again at the focus line.
 * Because the value is derived from scroll position rather than a one-shot
 * trigger, scrolling back up plays the same motion in reverse.
 *
 * One shared scroll/resize listener + one rAF drives every card (a per-card
 * listener would mean 99 of them), and cards far off-screen are skipped once
 * they reach their end state.
 */

/** Max rotateX at the viewport edges, in degrees. Kept gentle so neighbouring
 * cards never fold into each other. */
const MAX_TILT = 18
/** Max blur as a card leaves the focus line, in px. */
const MAX_BLUR = 2

interface Tile {
  el: HTMLElement
  last: number
  maxTilt: number
}

const tiles = new Set<Tile>()
let frame = 0
let bound = false

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

function writeVars(tile: Tile, position: number) {
  const { el, maxTilt } = tile
  const distance = Math.abs(position - 0.5) * 2 // 0 at the focus line, 1 at the edges
  const signed = (position - 0.5) * 2 // -1 entering from below, +1 leaving above
  const eased = distance * distance * (3 - 2 * distance) // smoothstep

  // Cards live in a tight grid, so the motion is almost entirely rotateX: any
  // sideways drift or skew makes neighbouring cards overlap and the page read
  // as clutter. Rows above the focus line lift away and rows below drop away,
  // so adjacent rows never collide either.
  const y = -signed * eased * 5 // %
  const tilt = -signed * maxTilt // deg

  // No translateZ: pushing a card toward the camera also scales it up, which is
  // enough to eat the 12px grid gap and make the row look crowded.
  el.style.setProperty(
    "--tile-transform",
    `translate3d(0%, ${y.toFixed(2)}%, 0px) rotateX(${tilt.toFixed(2)}deg)`,
  )
  el.style.setProperty("--tile-blur", `${(eased * MAX_BLUR).toFixed(2)}px`)
  el.style.setProperty("--tile-brightness", String(1 - eased * 0.3))
  el.style.setProperty("--tile-saturation", String(1 - eased * 0.35))
}

function update() {
  frame = 0
  if (typeof window === "undefined") return
  const vh = window.innerHeight

  for (const tile of tiles) {
    const rect = tile.el.getBoundingClientRect()
    const travel = vh + rect.height
    if (travel <= 0) continue

    const position = clamp01((vh - rect.top) / travel)
    // Skip cards that are far off-screen and already settled at their end state.
    if (position === 0 && tile.last === 0) continue
    if (position === 1 && tile.last === 1) continue
    if (Math.abs(position - tile.last) < 0.0005) continue

    tile.last = position
    writeVars(tile, position)
  }
}

function schedule() {
  if (!frame) frame = window.requestAnimationFrame(update)
}

/**
 * Register a card for the scroll tilt.
 * Returns an unsubscribe function. No-op under `prefers-reduced-motion`.
 */
export function registerScrollTilt(el: HTMLElement, maxTilt = MAX_TILT): () => void {
  if (typeof window === "undefined") return () => {}
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {}

  const tile: Tile = { el, last: NaN, maxTilt }
  tiles.add(tile)

  if (!bound) {
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    bound = true
  }
  schedule()

  return () => {
    tiles.delete(tile)
    el.style.removeProperty("--tile-transform")
    el.style.removeProperty("--tile-blur")
    el.style.removeProperty("--tile-brightness")
    el.style.removeProperty("--tile-saturation")
    if (tiles.size === 0 && bound) {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      bound = false
      if (frame) {
        window.cancelAnimationFrame(frame)
        frame = 0
      }
    }
  }
}
