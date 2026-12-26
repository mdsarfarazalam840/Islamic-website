"use client"

import { motion } from "framer-motion"
import { Play, Pause, Sparkles } from "lucide-react"
import type { Ayah, Surah, DisplayLang, WordEntry } from "@/types"
import { AyahActions } from "./AyahActions"
import { TafsirPanel } from "./TafsirPanel"
import { WordByWord } from "./WordByWord"
import { useAudioPlayer } from "./AudioPlayerContext"
import { cn } from "@/lib/utils"
import { dataLang, displayText } from "@/lib/lang"
import { useFontSize, getFontSizeClass } from "@/hooks/useFontSize"
import { useHifz } from "@/hooks/useHifz"

interface AyahDisplayProps {
  ayah: Ayah
  surah: Surah
  translationLang: DisplayLang
  showTranslation: boolean
  /** Show tappable words with per-word meanings instead of the plain verse. */
  wordByWord?: boolean
  /** Per-word data for this ayah, when loaded. */
  words?: WordEntry[]
  index: number
}

export function AyahDisplay({
  ayah,
  surah,
  translationLang,
  showTranslation,
  wordByWord = false,
  words,
  index,
}: AyahDisplayProps) {
  const isFirstAyah = ayah.ayahNumber === 1 && index === 0
  const { level } = useFontSize()
  const { playingAyahId, isPlaying, playAyah, canPlayAyah } = useAudioPlayer()
  const { cards, add, remove } = useHifz()
  const card = cards[ayah.number]
  const isActive = playingAyahId === ayah.number
  const isThisPlaying = isActive && isPlaying
  // Hinglish reads the Hindi translation and transliterates it; every other
  // language passes through displayText unchanged.
  const translation = displayText(ayah.translations[dataLang(translationLang)], translationLang)

  const toggleMemorize = () => {
    if (card) {
      remove(ayah.number)
      return
    }
    add(ayah.number, {
      surah: ayah.surahNumber,
      ayahNumber: ayah.ayahNumber,
      arabic: ayah.arabic,
      translation: translation,
    })
  }

  return (
    <motion.div
      id={`ayah-${ayah.number}`}
      data-ayah-global={ayah.number}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.03, ease: "easeOut" }}
      className={cn(
        "group relative rounded-xl border transition-all duration-300",
        isActive
          ? "border-gold-dim/50 bg-gold-dim/10 scriptorium-glow ring-1 ring-gold-dim/30"
          : isFirstAyah
            ? "border-gold-dim/20 bg-gold-dim/5 scriptorium-glow"
            : "border-border/20 bg-card/40 hover:border-gold-dim/15 hover:bg-card/60"
      )}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gold-dim/10 text-xs font-medium text-gold-light border border-gold-dim/20">
              {ayah.ayahNumber}
            </span>
            <button
              onClick={() => playAyah(ayah.number)}
              disabled={!canPlayAyah}
              title={
                canPlayAyah
                  ? undefined
                  : "This reciter only has full-surah audio — pick a verse-by-verse reciter to play single ayahs"
              }
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg border transition-all duration-200",
                !canPlayAyah
                  ? "cursor-not-allowed border-border/20 text-muted-foreground/40"
                  : isActive
                    ? "border-gold-dim/40 bg-gold-dim/20 text-gold-light"
                    : "border-border/20 text-muted-foreground hover:border-gold-dim/20 hover:text-gold-light hover:bg-gold-dim/10",
              )}
              aria-label={isThisPlaying ? `Pause ayah ${ayah.ayahNumber}` : `Play ayah ${ayah.ayahNumber}`}
            >
              {isThisPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5 translate-x-px" />}
            </button>
            <button
              onClick={toggleMemorize}
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg border transition-all duration-200",
                card
                  ? "border-emerald/40 bg-emerald/15 text-emerald"
                  : "border-border/20 text-muted-foreground hover:border-emerald/30 hover:bg-emerald/10 hover:text-emerald",
              )}
              aria-label={card ? "Remove from Hifz review" : "Add to Hifz review"}
              aria-pressed={!!card}
              title={card ? `In Hifz review · next ${card.interval}d interval` : "Memorize this ayah"}
            >
              <Sparkles className="size-3.5" />
            </button>
          </div>
          <AyahActions ayah={ayah} surah={surah} />
        </div>

        {wordByWord && words && words.length > 0 ? (
          <WordByWord
            words={words}
            translationLang={translationLang}
            ayahNumber={ayah.ayahNumber}
            className="mt-3"
          />
        ) : (
          <div className="mt-3 text-right">
            <p
              className={cn(
                "font-arabic text-foreground leading-[2.2]",
                getFontSizeClass(level, "quranArabic"),
              )}
              dir="rtl"
              lang="ar"
            >
              {isFirstAyah && (
                <span className="gold-drop-cap font-display font-black">
                  {ayah.arabic.charAt(0)}
                </span>
              )}
              <span className={isFirstAyah ? "" : ""}>
                {isFirstAyah ? ayah.arabic.slice(1) : ayah.arabic}
              </span>
              <span className="text-gold-dim/60 text-lg mr-2">﴿{ayah.ayahNumber}﴾</span>
            </p>
          </div>
        )}

        {showTranslation && (
          <div className="mt-4 border-t border-gold-dim/10 pt-4">
            <p
              className={cn("leading-relaxed text-muted-foreground", getFontSizeClass(level, "translation"))}
              // The translation follows the chosen language, so tell assistive
              // tech which one it is (Urdu also reads right-to-left).
              lang={translationLang === "ur" ? "ur" : translationLang === "en" ? "en" : "hi"}
              dir={translationLang === "ur" ? "rtl" : undefined}
            >
              {translation || "Translation not available"}
            </p>
          </div>
        )}

        <TafsirPanel
          surahNumber={ayah.surahNumber}
          ayahNumber={ayah.ayahNumber}
          preferredLang={translationLang}
        />
      </div>
    </motion.div>
  )
}
