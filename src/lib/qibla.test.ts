import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  angleDiff,
  compassPoint,
  distanceToKaaba,
  headingFromOrientation,
  isFacingQibla,
  qiblaBearing,
} from "./qibla"

describe("qibla", () => {
  it("computes the bearing to the Kaaba from known cities", () => {
    // New Delhi faces roughly west (266.6), London roughly east-south-east (119),
    // New York roughly east-north-east (58.5).
    assert.ok(Math.abs(qiblaBearing(28.6139, 77.209) - 266.6) < 0.2)
    assert.ok(Math.abs(qiblaBearing(51.5074, -0.1278) - 118.99) < 0.3)
    assert.ok(Math.abs(qiblaBearing(40.7128, -74.006) - 58.48) < 0.3)
  })

  it("returns 0-360 for every point", () => {
    for (const [lat, lon] of [[0, 0], [-33.9, 151.2], [64.1, -21.9], [-54.8, -68.3]]) {
      const b = qiblaBearing(lat, lon)
      assert.ok(b >= 0 && b < 360, `${lat},${lon} -> ${b}`)
    }
  })

  it("measures distance to the Kaaba", () => {
    assert.equal(distanceToKaaba(21.4225241, 39.8261818), 0)
    const delhi = distanceToKaaba(28.6139, 77.209)
    assert.ok(delhi > 3500 && delhi < 4200, `got ${delhi}`)
  })

  it("computes the shortest signed angle difference", () => {
    assert.equal(angleDiff(10, 350), 20)
    assert.equal(angleDiff(350, 10), -20)
    assert.equal(angleDiff(180, 0), 180)
  })

  it("knows when the device faces the qibla", () => {
    assert.equal(isFacingQibla(266, 266.6), true)
    assert.equal(isFacingQibla(300, 266.6), false)
    assert.equal(isFacingQibla(359, 1), true)
  })

  it("reads headings from iOS and Android orientation events", () => {
    assert.equal(headingFromOrientation({ webkitCompassHeading: 45 }), 45)
    assert.equal(headingFromOrientation({ alpha: 90, absolute: true }), 270)
    assert.equal(headingFromOrientation({ alpha: 90, absolute: false }), null)
    assert.equal(headingFromOrientation({}), null)
  })

  it("names compass points", () => {
    assert.equal(compassPoint(0), "N")
    assert.equal(compassPoint(90), "E")
    assert.equal(compassPoint(267), "W")
    assert.equal(compassPoint(359), "N")
  })
})
