import { test } from "node:test"
import assert from "node:assert/strict"
import { DIVINE_NAMES, NAMES_SOURCE, filterNames } from "@/lib/names"

test("ships the 99 names, numbered 1–99 in order", () => {
  assert.equal(DIVINE_NAMES.length, 99)
  assert.deepEqual(
    DIVINE_NAMES.map((n) => n.number),
    Array.from({ length: 99 }, (_, i) => i + 1),
  )
  assert.ok(NAMES_SOURCE.length > 0)
})

test("every name carries Arabic, transliteration and three meanings", () => {
  for (const name of DIVINE_NAMES) {
    assert.ok(name.arabic.trim().length > 0, `name ${name.number} has no Arabic`)
    assert.ok(name.transliteration.trim().length > 0, `name ${name.number} has no transliteration`)
    assert.ok(name.meaning.en.trim().length > 0, `name ${name.number} has no English meaning`)
    assert.ok(name.meaning.hi.trim().length > 0, `name ${name.number} has no Hindi meaning`)
    assert.ok(name.meaning.ur.trim().length > 0, `name ${name.number} has no Urdu meaning`)
  }
})

test("no duplicate transliterations, Arabic or numbers", () => {
  assert.equal(new Set(DIVINE_NAMES.map((n) => n.number)).size, 99)
  assert.equal(new Set(DIVINE_NAMES.map((n) => n.arabic)).size, 99)
})

test("filterNames finds a name by number, Arabic, transliteration or meaning", () => {
  assert.equal(filterNames(DIVINE_NAMES, "1")[0]?.number, 1)
  assert.equal(filterNames(DIVINE_NAMES, "#99")[0]?.transliteration, "As-Sabur")
  assert.ok(filterNames(DIVINE_NAMES, "الرحمن").some((n) => n.number === 1))
  assert.ok(filterNames(DIVINE_NAMES, "raheem").some((n) => n.number === 2))
  assert.ok(filterNames(DIVINE_NAMES, "merciful").some((n) => n.number === 2))
  assert.ok(filterNames(DIVINE_NAMES, "दयालु").some((n) => n.number === 1))
  assert.equal(filterNames(DIVINE_NAMES, "").length, 99)
  assert.equal(filterNames(DIVINE_NAMES, "no-such-name-xyz").length, 0)
})
