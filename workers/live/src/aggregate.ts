/**
 * Pure presence aggregation, split out of the Durable Object so the counting
 * rules can be unit-tested without a Workers runtime.
 *
 * The rules, in one place:
 *  - a reader tab counts only while it is visible, or while it is playing
 *    audio (someone listening in the background is still present);
 *  - people are deduped by browser id, so five tabs are one person;
 *  - a tab with no browser id (old client, storage disabled) counts alone.
 */

export type Mode = "reader" | "stats"

export interface Attachment {
  /** Random per connection, used as the activity-feed key. */
  id: string
  /**
   * Random per browser (localStorage), identical across that browser's tabs.
   * Empty when the client is old or storage is unavailable.
   */
  client: string
  mode: Mode
  /** Normalized page path this tab is on. */
  path: string
  /** Coarse site section ("quran", "hadith", …). */
  section: string
  surah: number | null
  name: string | null
  playing: boolean
  reciter: string | null
  /** False while the tab is in the background and silent. */
  visible: boolean
  /** Last ping/track, epoch ms. */
  ts: number
}

export interface SurahRow {
  surah: number
  name: string
  readers: number
  listeners: number
}

export interface PageRow {
  path: string
  readers: number
  /** Surah name when this path is a surah page, otherwise null. */
  name: string | null
}

export interface PresenceTotals {
  /** Distinct people present. */
  total: number
  /** Raw present tabs behind `total`; never below it. */
  tabs: number
  pages: Map<string, { readers: number; name: string | null }>
  surahs: Map<number, SurahRow>
}

/** Count the present people, pages, and surahs across every open socket. */
export function aggregatePresence(
  attachments: Iterable<Attachment | null>,
): PresenceTotals {
  const pages = new Map<string, { readers: number; name: string | null }>()
  const surahs = new Map<number, SurahRow>()
  const people = new Set<string>()
  let tabs = 0

  for (const attachment of attachments) {
    if (!attachment || attachment.mode !== "reader") continue
    // A hidden tab that is not playing is not someone "here" - they are not
    // looking at the site. Counting it would make this a tab count, not a
    // people count.
    if (!attachment.visible && !attachment.playing) continue

    tabs += 1
    people.add(attachment.client || attachment.id)

    const page = pages.get(attachment.path) ?? { readers: 0, name: null }
    page.readers += 1
    if (!page.name && attachment.name) page.name = attachment.name
    pages.set(attachment.path, page)

    if (attachment.surah !== null) {
      const row = surahs.get(attachment.surah) ?? {
        surah: attachment.surah,
        name: attachment.name ?? `Surah ${attachment.surah}`,
        readers: 0,
        listeners: 0,
      }
      row.readers += 1
      if (attachment.playing) row.listeners += 1
      surahs.set(attachment.surah, row)
    }
  }

  return { total: people.size, tabs, pages, surahs }
}
