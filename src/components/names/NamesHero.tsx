"use client"

import { useRef } from "react"
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { Sparkles } from "lucide-react"

/**
 * The page heading, given a scroll-driven 3D perspective (the 3D perspective
 * text pattern from Skiper UI): as the reader scrolls down the title tilts
 * back, lifts and fades. Static under `prefers-reduced-motion`.
 */
export function NamesHero() {
  const ref = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  })

  const rotateX = useTransform(scrollYProgress, [0, 1], [0, 26])
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.94])
  const y = useTransform(scrollYProgress, [0, 1], [0, 72])
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])

  return (
    <div ref={ref} className="mb-8 text-center" style={{ perspective: 900 }}>
      <motion.div
        style={
          reduceMotion
            ? undefined
            : { rotateX, scale, y, opacity, transformOrigin: "50% 0%", transformStyle: "preserve-3d" }
        }
      >
        <p
          className="font-arabic text-3xl text-gold-light drop-shadow-[0_0_24px_oklch(0.78_0.09_85/0.35)] sm:text-4xl"
          dir="rtl"
          lang="ar"
        >
          أسماء الله الحسنى
        </p>
        <h1 className="mt-2 flex items-center justify-center gap-2 text-2xl font-display gold-gradient-text font-bold">
          <Sparkles className="size-5 text-gold-light" aria-hidden="true" />
          The 99 Names of Allah
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Asma ul Husna — Arabic, transliteration and meanings in English, Hindi and Urdu
        </p>
      </motion.div>
    </div>
  )
}
