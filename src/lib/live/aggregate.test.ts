import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  aggregatePresence,
  type Attachment,
} from "../../../workers/live/src/aggregate"

function tab(patch: Partial<Attachment> = {}): Attachment {
  return {
    id: crypto.randomUUID(),
    client: "",
    mode: "reader",
    path: "/",
    section: "home",
    surah: null,
    name: null,
    playing: false,
    reciter: null,
    visible: true,
    ts: Date.now(),
    ...patch,
  }
}

describe("aggregatePresence", () => {
  it("counts one visible tab as one person", () => {
    const result = aggregatePresence([tab({ client: "browser-a" })])
    assert.equal(result.total, 1)
    assert.equal(result.tabs, 1)
  })

  it("counts several tabs of the same browser as one person", () => {
    const result = aggregatePresence([
      tab({ client: "browser-a", path: "/quran/2/" }),
      tab({ client: "browser-a", path: "/hadith/" }),
      tab({ client: "browser-a", path: "/" }),
    ])
    assert.equal(result.total, 1)
    assert.equal(result.tabs, 3)
    assert.equal(result.pages.get("/quran/2/")?.readers, 1)
  })

  it("counts different browsers as different people", () => {
    const result = aggregatePresence([
      tab({ client: "browser-a" }),
      tab({ client: "browser-b" }),
    ])
    assert.equal(result.total, 2)
  })

  it("counts tabs without a browser id individually", () => {
    const result = aggregatePresence([tab(), tab()])
    assert.equal(result.total, 2)
  })

  it("drops hidden tabs that are not playing", () => {
    const result = aggregatePresence([
      tab({ client: "browser-a", visible: false }),
      tab({ client: "browser-b" }),
    ])
    assert.equal(result.total, 1)
    assert.equal(result.tabs, 1)
  })

  it("keeps a hidden tab while it plays audio", () => {
    const result = aggregatePresence([
      tab({
        client: "browser-a",
        visible: false,
        playing: true,
        surah: 2,
        name: "Al-Baqarah",
        reciter: "Alafasy",
      }),
    ])
    assert.equal(result.total, 1)
    assert.equal(result.surahs.get(2)?.listeners, 1)
  })

  it("ignores stats-mode connections", () => {
    const result = aggregatePresence([
      tab({ mode: "stats", client: "dashboard" }),
      tab({ client: "browser-a" }),
    ])
    assert.equal(result.total, 1)
    assert.equal(result.tabs, 1)
  })

  it("aggregates per-surah readers and listeners", () => {
    const result = aggregatePresence([
      tab({ client: "a", surah: 2, name: "Al-Baqarah", playing: true }),
      tab({ client: "b", surah: 2, name: "Al-Baqarah" }),
      tab({ client: "c", surah: 36, name: "Ya-Sin" }),
    ])
    assert.equal(result.surahs.get(2)?.readers, 2)
    assert.equal(result.surahs.get(2)?.listeners, 1)
    assert.equal(result.surahs.get(36)?.readers, 1)
  })

  it("never reports fewer tabs than people", () => {
    const result = aggregatePresence([
      tab({ client: "a" }),
      tab({ client: "a" }),
      tab({ client: "b" }),
    ])
    assert.ok(result.tabs >= result.total)
  })

  it("handles no sockets", () => {
    const result = aggregatePresence([])
    assert.equal(result.total, 0)
    assert.equal(result.tabs, 0)
    assert.equal(result.pages.size, 0)
  })
})
