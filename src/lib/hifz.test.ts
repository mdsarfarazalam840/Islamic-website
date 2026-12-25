import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  DAY_MS,
  dueCards,
  dueLabel,
  newCard,
  parseCards,
  schedule,
} from "./hifz"

const NOW = 1_790_000_000_000

describe("hifz scheduling", () => {
  it("starts a new card due immediately", () => {
    const card = newCard(10, NOW)
    assert.equal(card.due, NOW)
    assert.equal(card.interval, 0)
    assert.equal(card.reps, 0)
  })

  it("grows the interval with good reviews", () => {
    let card = newCard(10, NOW)
    card = schedule(card, "good", NOW)
    assert.equal(card.interval, 3) // round(1 * 2.5)
    card = schedule(card, "good", NOW)
    assert.equal(card.interval, 8) // round(3 * 2.5)
    assert.equal(card.reps, 2)
  })

  it("resets on again and records a lapse only after learning", () => {
    let card = schedule(newCard(10, NOW), "good", NOW)
    card = schedule(card, "again", NOW)
    assert.equal(card.interval, 1)
    assert.equal(card.reps, 0)
    assert.equal(card.lapses, 1)
    assert.ok(card.ease < 2.5)

    // Forgetting a never-learned card is not a lapse.
    const fresh = schedule(newCard(11, NOW), "again", NOW)
    assert.equal(fresh.lapses, 0)
  })

  it("schedules the next review from the grade", () => {
    const card = schedule(newCard(10, NOW), "good", NOW)
    assert.equal(card.due, NOW + card.interval * DAY_MS)
  })

  it("easy grows fastest and raises ease; hard lowers it", () => {
    const base = schedule(newCard(10, NOW), "good", NOW)
    const easy = schedule(base, "easy", NOW)
    const hard = schedule(base, "hard", NOW)
    const good = schedule(base, "good", NOW)
    assert.ok(easy.interval >= good.interval)
    assert.ok(good.interval >= hard.interval)
    assert.ok(easy.ease > base.ease)
    assert.ok(hard.ease < base.ease)
  })

  it("never drops ease below 1.3 or interval above 365", () => {
    let card = newCard(10, NOW)
    for (let i = 0; i < 30; i++) card = schedule(card, "again", NOW)
    assert.equal(card.ease, 1.3)
    let fast = newCard(11, NOW)
    for (let i = 0; i < 30; i++) fast = schedule(fast, "easy", NOW)
    assert.ok(fast.interval <= 365)
  })

  it("filters and sorts due cards", () => {
    const cards = {
      1: { ...newCard(1), due: NOW - 10 },
      2: { ...newCard(2), due: NOW + DAY_MS },
      3: { ...newCard(3), due: NOW - 1000 },
    }
    const due = dueCards(Object.values(cards), NOW)
    // Soonest due first: ayah 3 is overdue by 1000ms, ayah 1 by 10ms.
    assert.deepEqual(due.map((c) => c.ayah), [3, 1])
  })

  it("labels due state in plain words", () => {
    assert.equal(dueLabel(newCard(1, NOW), NOW), "due now")
    assert.equal(dueLabel({ ...newCard(1), due: NOW + DAY_MS }, NOW), "in 1 day")
    assert.equal(dueLabel({ ...newCard(1), due: NOW + 3 * DAY_MS }, NOW), "in 3 days")
  })

  it("stores verse context so review works from any page", () => {
    const card = newCard(6225, NOW, {
      surah: 112,
      ayahNumber: 4,
      arabic: "وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ",
      translation: "There is no one comparable to Him.",
    })
    assert.equal(card.surah, 112)
    assert.equal(card.ayahNumber, 4)
    // Survives the storage round-trip through parseCards.
    const parsed = parseCards({ 6225: card })[6225]
    assert.equal(parsed.surah, 112)
    assert.equal(parsed.arabic, card.arabic)
    // Scheduling keeps the context.
    const next = schedule(parsed, "good", NOW)
    assert.equal(next.surah, 112)
    assert.equal(next.translation, card.translation)
  })

  it("drops malformed stored cards", () => {
    const parsed = parseCards({
      1: { due: NOW, interval: 2, ease: 2.5, reps: 1, lapses: 0, reviewed: NOW },
      2: { due: "soon" },
      bad: { due: NOW, interval: 1, ease: 2 },
    })
    assert.deepEqual(Object.keys(parsed), ["1"])
    assert.equal(parseCards(null)["1"], undefined)
  })
})
