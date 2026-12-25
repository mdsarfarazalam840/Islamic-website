import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  PUZZLE_LAUNCH,
  bankOrder,
  formatElapsed,
  isSolved,
  localDayNumber,
  puzzleIndexForDay,
  puzzleNumber,
  shuffledOrder,
  tokenize,
} from "./puzzle"

describe("ayah puzzle", () => {
  it("numbers the first puzzle day as #1 and clamps earlier days", () => {
    const launch = localDayNumber(new Date(PUZZLE_LAUNCH.year, PUZZLE_LAUNCH.month, PUZZLE_LAUNCH.day))
    assert.equal(puzzleNumber(launch), 1)
    assert.equal(puzzleNumber(launch + 9), 10)
    assert.equal(puzzleNumber(launch - 5), 1)
  })

  it("walks the pool in order and wraps around", () => {
    const launch = localDayNumber(new Date(PUZZLE_LAUNCH.year, PUZZLE_LAUNCH.month, PUZZLE_LAUNCH.day))
    assert.equal(puzzleIndexForDay(launch, 10), 0)
    assert.equal(puzzleIndexForDay(launch + 3, 10), 3)
    assert.equal(puzzleIndexForDay(launch + 10, 10), 0)
    assert.equal(puzzleIndexForDay(launch - 1, 10), 9)
    assert.equal(puzzleIndexForDay(launch, 0), 0)
  })

  it("tokenizes whitespace into trimmed chips", () => {
    assert.deepEqual(tokenize("  Surely   with hardship\nthere is ease. "), [
      "Surely",
      "with",
      "hardship",
      "there",
      "is",
      "ease.",
    ])
  })

  it("shuffles deterministically per seed and never leaves the answer in order", () => {
    const words = "You alone we worship and to You alone turn for help.".split(" ")
    const a = shuffledOrder(words, "1:5:100")
    const b = shuffledOrder(words, "1:5:100")
    assert.deepEqual(a, b)
    assert.deepEqual([...a].sort((x, y) => x - y), words.map((_, i) => i))
    assert.ok(!a.every((value, i) => value === i), "shuffle must differ from the solved order")

    const c = shuffledOrder(words, "1:5:101")
    assert.deepEqual([...c].sort((x, y) => x - y), words.map((_, i) => i))
    assert.ok(!c.every((value, i) => value === i))
  })

  it("handles single-word and two-word lists", () => {
    assert.deepEqual(shuffledOrder(["Peace"], "x"), [0])
    const two = shuffledOrder(["a", "b"], "x")
    assert.deepEqual([...two].sort((x, y) => x - y), [0, 1])
    assert.notDeepEqual(two, [0, 1])
  })

  it("checks answers by word text, so repeated words are interchangeable", () => {
    const words = ["a", "b", "a"]
    assert.equal(isSolved(words, [0, 1, 2]), true)
    assert.equal(isSolved(words, [1, 0, 2]), false)
    assert.equal(isSolved(words, [0, 1]), false)
    // "a" chips swapped still read "a b a"
    assert.equal(isSolved(words, [2, 1, 0]), true)
  })

  it("returns the chips still in the bank in display order", () => {
    assert.deepEqual(bankOrder([3, 0, 2, 1], [0]), [3, 2, 1])
    assert.deepEqual(bankOrder([3, 0, 2, 1], [3, 0, 2, 1]), [])
  })

  it("formats elapsed seconds as m:ss", () => {
    assert.equal(formatElapsed(0), "0:00")
    assert.equal(formatElapsed(42), "0:42")
    assert.equal(formatElapsed(127), "2:07")
  })
})
