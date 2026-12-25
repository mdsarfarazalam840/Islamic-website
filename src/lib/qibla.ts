/**
 * Qibla direction helpers.
 *
 * The bearing itself is adhan's great-circle calculation (the same library
 * the prayer times use); this module adds the compass math the UI needs.
 */

import { Coordinates, Qibla } from "adhan"

/** Coordinates of the Kaaba (adhan uses the same point). */
export const KAABA = { latitude: 21.4225241, longitude: 39.8261818 } as const

/** Degrees clockwise from true north to the Kaaba, 0-360. */
export function qiblaBearing(latitude: number, longitude: number): number {
  const bearing = Qibla(new Coordinates(latitude, longitude))
  return ((bearing % 360) + 360) % 360
}

/** Great-circle distance in km to the Kaaba. */
export function distanceToKaaba(latitude: number, longitude: number): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(KAABA.latitude - latitude)
  const dLon = toRad(KAABA.longitude - longitude)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(latitude)) * Math.cos(toRad(KAABA.latitude)) * Math.sin(dLon / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(a)))
}

/** Shortest signed angular difference a - b, in (-180, 180]. */
export function angleDiff(a: number, b: number): number {
  let diff = ((a - b + 540) % 360) - 180
  if (diff === -180) diff = 180
  return diff
}

/** True when the device is pointing within `tolerance` degrees of the Qibla. */
export function isFacingQibla(heading: number, qibla: number, tolerance = 5): boolean {
  return Math.abs(angleDiff(qibla, heading)) <= tolerance
}

export interface CompassReading {
  /** Degrees clockwise from true north that the top of the device points. */
  heading: number
}

/**
 * Compute a compass heading from a DeviceOrientationEvent-like object.
 *
 * Prefers `webkitCompassHeading` (iOS, already relative to true north), then
 * `alpha` with `absolute: true` (Android, clockwise from north). Returns null
 * when the event carries no usable absolute orientation - many desktops never
 * fire these events at all.
 */
export function headingFromOrientation(event: {
  alpha?: number | null
  absolute?: boolean
  webkitCompassHeading?: number
}): number | null {
  if (typeof event.webkitCompassHeading === "number" && Number.isFinite(event.webkitCompassHeading)) {
    return ((event.webkitCompassHeading % 360) + 360) % 360
  }
  if (event.absolute !== true) return null
  if (typeof event.alpha !== "number" || !Number.isFinite(event.alpha)) return null
  // deviceorientation alpha is counter-clockwise from north; heading is clockwise.
  return ((360 - event.alpha) % 360 + 360) % 360
}

/** 16-point compass abbreviation for a heading. */
export function compassPoint(heading: number): string {
  const points = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
  const index = Math.round((((heading % 360) + 360) % 360) / 22.5) % 16
  return points[index]
}
