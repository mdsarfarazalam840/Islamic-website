"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Compass, Navigation, RotateCw, Smartphone } from "lucide-react"
import {
  compassPoint,
  distanceToKaaba,
  headingFromOrientation,
  isFacingQibla,
  qiblaBearing,
} from "@/lib/qibla"
import { cn } from "@/lib/utils"

interface QiblaCompassProps {
  latitude: number
  longitude: number
  className?: string
}

/** iOS gate for motion sensors; other platforms expose the event directly. */
function requestOrientationPermission(): Promise<boolean> {
  type PermissionCapable = { requestPermission?: () => Promise<"granted" | "denied"> }
  const ctor = typeof window !== "undefined" ? (window.DeviceOrientationEvent as unknown as PermissionCapable | undefined) : undefined
  if (ctor && typeof ctor.requestPermission === "function") {
    return ctor
      .requestPermission()
      .then((result) => result === "granted")
      .catch(() => false)
  }
  return Promise.resolve(true)
}

/**
 * Qibla compass for the prayer settings location.
 *
 * The bearing is computed once per coordinates; the compass needs a live
 * device-orientation heading, which desktops usually don't have - in that
 * case the dial shows the fixed Qibla direction relative to north so the user
 * can still align a physical compass.
 */
export function QiblaCompass({ latitude, longitude, className }: QiblaCompassProps) {
  const bearing = useMemo(() => qiblaBearing(latitude, longitude), [latitude, longitude])
  const distance = useMemo(() => distanceToKaaba(latitude, longitude), [latitude, longitude])
  const [heading, setHeading] = useState<number | null>(null)
  const [listening, setListening] = useState(false)
  const [permissionDenied, setPermissionDenied] = useState(false)
  const cleanupRef = useRef<(() => void) | null>(null)

  const stop = useCallback(() => {
    cleanupRef.current?.()
    cleanupRef.current = null
    setListening(false)
  }, [])

  const start = useCallback(async () => {
    const allowed = await requestOrientationPermission()
    if (!allowed) {
      setPermissionDenied(true)
      return
    }
    setPermissionDenied(false)

    const onOrientation = (event: DeviceOrientationEvent) => {
      const h = headingFromOrientation(event as DeviceOrientationEvent & {
        absolute?: boolean
        webkitCompassHeading?: number
      })
      if (h !== null) setHeading(h)
    }
    window.addEventListener("deviceorientationabsolute", onOrientation as EventListener, true)
    window.addEventListener("deviceorientation", onOrientation, true)
    cleanupRef.current = () => {
      window.removeEventListener("deviceorientationabsolute", onOrientation as EventListener, true)
      window.removeEventListener("deviceorientation", onOrientation, true)
    }
    setListening(true)
  }, [])

  useEffect(() => stop, [stop])

  const facing = heading !== null && isFacingQibla(heading, bearing)
  // The dial turns so the device heading is at the top; the needle sits at the
  // Qibla bearing relative to the device, i.e. bearing - heading.
  const dialRotation = heading !== null ? -heading : 0
  const needleRotation = bearing - (heading ?? 0)

  return (
    <div
      className={cn("glass rounded-2xl p-6", className)}
      data-qibla-compass
      aria-label="Qibla direction"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-dim">
          <Compass className="size-3.5" aria-hidden="true" />
          Qibla direction
        </p>
        <span className="text-xs text-muted-foreground/70">{distance.toLocaleString()} km to Makkah</span>
      </div>

      <div className="mt-6 flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-8">
        <div
          className="relative size-56 shrink-0 rounded-full border border-gold-dim/30 bg-space-deep/60"
          role="img"
          aria-label={`Qibla is ${Math.round(bearing)} degrees clockwise from north`}
        >
          {/* rotating dial: N/E/S/W + ticks */}
          <div
            className="absolute inset-0 transition-transform duration-200 ease-out"
            style={{ transform: `rotate(${dialRotation}deg)` }}
            data-qibla-dial
          >
            {(["N", "E", "S", "W"] as const).map((point, i) => (
              <span
                key={point}
                className={cn(
                  "absolute left-1/2 top-2 -translate-x-1/2 text-xs font-semibold",
                  point === "N" ? "text-gold-light" : "text-muted-foreground/70",
                )}
                style={{ transform: `rotate(${i * 90}deg) translateY(0) `, transformOrigin: "50% 6.5rem" }}
              >
                {point}
              </span>
            ))}
            {Array.from({ length: 36 }).map((_, i) => (
              <span
                key={i}
                className={cn("absolute left-1/2 top-1.5 h-2 w-px -translate-x-1/2", i % 9 === 0 ? "bg-gold-dim/70 h-3" : "bg-border/60")}
                style={{ transform: `rotate(${i * 10}deg)`, transformOrigin: "50% 6.5rem" }}
                aria-hidden="true"
              />
            ))}
          </div>

          {/* fixed Qibla needle */}
          <div
            className="absolute inset-0 transition-transform duration-200 ease-out"
            style={{ transform: `rotate(${needleRotation}deg)` }}
            data-qibla-needle
          >
            <div className="absolute left-1/2 top-4 bottom-1/2 w-1 -translate-x-1/2 rounded-full bg-gradient-to-t from-transparent via-gold-dim/70 to-gold-light" />
            <div className="absolute left-1/2 top-3 -translate-x-1/2">
              <Navigation className="size-5 fill-gold-light text-gold-light" aria-hidden="true" />
            </div>
          </div>

          {/* Kaaba marker at center */}
          <div
            className={cn(
              "absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg border transition-colors",
              facing ? "border-emerald bg-emerald/20 text-emerald" : "border-gold-dim/40 bg-space-deep text-gold-light",
            )}
          >
            <span className="font-arabic text-lg" aria-hidden="true">🕋</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-sm text-muted-foreground">From your location, facing Makkah is</p>
          <p className="mt-1 font-display text-3xl font-semibold text-gold-light" data-qibla-bearing>
            {Math.round(bearing)}°
          </p>
          <p className="text-xs text-muted-foreground">
            {compassPoint(bearing)} · {bearing.toFixed(1)}° clockwise from true north
          </p>

          {heading !== null ? (
            <p
              className={cn(
                "mt-3 flex items-center justify-center gap-2 text-sm font-medium sm:justify-start",
                facing ? "text-emerald" : "text-muted-foreground",
              )}
              data-qibla-status
            >
              {facing ? <CheckMark /> : <RotateCw className="size-3.5" aria-hidden="true" />}
              {facing
                ? "You are facing the Qibla"
                : `Turn ${Math.round(Math.abs(((bearing - heading + 540) % 360) - 180))}° ${
                    ((bearing - heading + 540) % 360) - 180 > 0 ? "right" : "left"
                  }`}
            </p>
          ) : (
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Compass not active. On a phone, tap the button to use your device orientation;
              otherwise align a physical compass to {Math.round(bearing)}°.
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            {!listening ? (
              <button
                type="button"
                onClick={start}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-gold-dim/30 px-4 text-sm font-medium text-gold-light transition-colors hover:bg-gold-dim/10"
              >
                <Smartphone className="size-4" aria-hidden="true" />
                Use device compass
              </button>
            ) : (
              <button
                type="button"
                onClick={stop}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border/50 px-4 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Stop compass
              </button>
            )}
            {permissionDenied && (
              <span className="text-xs text-destructive" role="alert">
                Motion permission was denied.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function CheckMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
