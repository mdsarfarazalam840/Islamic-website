import type { Metadata } from "next"
import { NamesHero } from "@/components/names/NamesHero"
import { NamesClient } from "@/components/names/NamesClient"

export const metadata: Metadata = {
  title: "99 Names of Allah — Asma ul Husna — Noor",
  description:
    "The 99 Names of Allah (Asma ul Husna) with Arabic, transliteration, and meanings in English, Hindi, and Urdu — searchable and bookmarkable.",
}

export default function NamesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
      <NamesHero />
      <NamesClient />
    </div>
  )
}
