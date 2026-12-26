// End-to-end smoke check of the static export, served the way GitHub Pages
// serves it (under the /Islamic-website subpath). Verifies the manifest/icon
// fix, the sitemap additions, and that the app still renders.
import http from "node:http"
import fs from "node:fs"
import path from "node:path"
import { chromium } from "playwright"

const ROOT = path.resolve("out")
const PREFIX = "/Islamic-website"
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
  ".webmanifest": "application/manifest+json",
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost")
  let p = decodeURIComponent(url.pathname)
  if (p.startsWith(PREFIX)) p = p.slice(PREFIX.length) || "/"
  const candidates = [
    path.join(ROOT, p),
    path.join(ROOT, p, "index.html"),
    path.join(ROOT, p + ".html"),
  ]
  for (const file of candidates) {
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.writeHead(200, { "content-type": MIME[path.extname(file)] ?? "application/octet-stream" })
      fs.createReadStream(file).pipe(res)
      return
    }
  }
  res.writeHead(404).end("not found")
})

await new Promise((r) => server.listen(0, r))
const port = server.address().port
const base = `http://127.0.0.1:${port}${PREFIX}/`

const checks = []
const check = (name, ok, detail = "") => {
  checks.push({ name, ok, detail })
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`)
}

const browser = await chromium.launch()
const context = await browser.newContext()

// ---- raw HTTP checks --------------------------------------------------------
const httpCheck = async (url, label) => {
  const r = await fetch(url)
  check(label, r.status === 200, `${r.status} ${url.replace(base, "/")}`)
  return r
}

const manifestRes = await httpCheck(base + "manifest.json", "manifest.json is served")
const manifest = await manifestRes.json()
for (const ic of manifest.icons) {
  const r = await fetch(new URL(ic.src, base + "manifest.json"))
  check(`manifest icon ${ic.src} resolves`, r.status === 200, `${r.status}`)
}

const sitemapRes = await httpCheck(base + "sitemap.xml", "sitemap.xml is served")
const sitemap = await sitemapRes.text()
check("sitemap lists /names", sitemap.includes(`${PREFIX}/names`))
check("sitemap lists /tasbih", sitemap.includes(`${PREFIX}/tasbih`))
check("sitemap lists /live", sitemap.includes(`${PREFIX}/live`))
for (const c of ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik"]) {
  check(`sitemap lists hadith/${c} book pages`, sitemap.includes(`${PREFIX}/hadith/${c}/1`))
}

const missing = await fetch(base + "data/hadith/hadith-all.json")
check("hadith-all.json is no longer deployed", missing.status === 404, `${missing.status}`)

const robotsRes = await httpCheck(base + "robots.txt", "robots.txt is served")
check("robots points at the sitemap", (await robotsRes.text()).includes("sitemap.xml"))

// ---- browser checks --------------------------------------------------------
const page = await context.newPage()
// Next's router prefetches `__next.<segment>.__PAGE__.txt` RSC payloads, which
// the static export writes to `__next.<segment>/__PAGE__.txt` — so they 404 on
// a plain static host and the link falls back to a full navigation. Pre-existing
// and harmless, so they are tracked as warnings rather than failures.
const isPrefetchMiss = (url) => /__next\.[^/]*__PAGE__\.txt/.test(url) || /__next\.[^/]*\.txt/.test(url)

const errors = []
const warnings = []
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`))
page.on("console", (m) => {
  if (m.type() !== "error") return
  const text = `${m.text()} (${m.location().url ?? ""})`
  ;(isPrefetchMiss(m.location().url ?? "") ? warnings : errors).push(`console: ${text}`)
})
page.on("response", (r) => {
  if (r.status() < 400) return
  const line = `HTTP ${r.status()} ${r.url()}`
  ;(isPrefetchMiss(r.url()) ? warnings : errors).push(line)
})

await page.goto(base, { waitUntil: "networkidle" })
check("home renders the Noor hero", (await page.locator("h1").first().textContent())?.includes("Noor") ?? false)
check("apple-touch-icon link present", (await page.locator('link[rel="apple-touch-icon"]').count()) === 1)
check("canonical points at the deployed URL",
  (await page.locator('link[rel="canonical"]').getAttribute("href"))?.endsWith("/Islamic-website/") ?? false)

await page.goto(base + "quran/1/", { waitUntil: "networkidle" })
const arabicBlocks = await page.locator('[lang="ar"]').count()
check("surah page renders Arabic with lang=ar", arabicBlocks > 5, `${arabicBlocks} nodes`)
const arabicVisible = await page.locator('.font-arabic[lang="ar"]').first().isVisible()
check("Arabic text is visible", arabicVisible)

// mobile layout: bottom nav still renders
await page.setViewportSize({ width: 390, height: 844 })
await page.goto(base + "quran/1/", { waitUntil: "networkidle" })
check("mobile bottom nav renders", (await page.locator('nav[aria-label="Mobile navigation"]').count()) === 1)

// hadith book page (a collection that was previously absent from the sitemap)
await page.setViewportSize({ width: 1280, height: 900 })
await page.goto(base + "hadith/tirmidhi/1/", { waitUntil: "networkidle" })
check("hadith book page renders hadith text", (await page.locator('[lang="ar"]').count()) > 0)

// knowledge base article
await page.goto(base + "knowledge-base/basics/basics-belief-in-allah/", { waitUntil: "networkidle" })
check("knowledge article renders", (await page.locator("h1").count()) > 0)

// search page
await page.goto(base + "search/", { waitUntil: "networkidle" })
check("search page renders an input", (await page.locator('input[type="search"], input[type="text"]').count()) > 0)

// 99 Names of Allah page: all 99 render, search narrows, language switch works,
// and bookmarking flows into /saved
await page.goto(base + "names/", { waitUntil: "networkidle" })
const nameCards = await page.locator('ul[id], main ul > li[id^="name-"]').count()
check("names page renders all 99 names", nameCards === 99, `${nameCards} cards`)

const nameSearch = page.locator('input[aria-label="Search the 99 names"]')
await nameSearch.fill("raheem")
check("names search narrows the list", (await page.locator('main ul > li[id^="name-"]').count()) === 1)
await nameSearch.fill("")

await page.getByRole("button", { name: "हिन्दी" }).click()
check("hindi meaning shows", (await page.locator('main').textContent())?.includes("अत्यंत दयालु") ?? false)
await page.getByRole("button", { name: "English" }).click()

// The page uses smooth scrolling, so jump to the top before clicking the first
// card's bookmark (otherwise Playwright's scroll-into-view never settles).
await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
// scroll-driven 3D tilt: tiles tilt as they cross the viewport, and scrolling
// back up restores the same transform (bidirectional).
const readTiles = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('main ul > li[id^="name-"]')]
      .slice(0, 6)
      .map((t) => t.style.getPropertyValue("--tile-transform")),
  )
const countTileOverlaps = () =>
  page.evaluate(() => {
    const tiles = [...document.querySelectorAll('main ul > li[id^="name-"]')].slice(0, 18)
    const rects = tiles.map((t) => ({
      id: t.id,
      r: t.querySelector(".name-tilt").getBoundingClientRect(),
    }))
    const hits = []
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i].r
        const c = rects[j].r
        const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left)
        const oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)
        if (ox > 1 && oy > 1) hits.push(`${rects[i].id}~${rects[j].id}`)
      }
    }
    return hits
  })

await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }))
await page.waitForTimeout(300)
const tilesDown = await readTiles()
const overlaps300 = await countTileOverlaps()
check("3D tilt never makes cards overlap (scroll 300)", overlaps300.length === 0, overlaps300.slice(0, 4).join(", "))
await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }))
await page.waitForTimeout(300)
const tilesFurther = await readTiles()
const overlaps700 = await countTileOverlaps()
check("3D tilt never makes cards overlap (scroll 700)", overlaps700.length === 0, overlaps700.slice(0, 4).join(", "))
await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }))
await page.waitForTimeout(300)
const tilesBack = await readTiles()
check("scroll drives a 3D tile transform", tilesDown.some((t) => /rotateX/.test(t)))
check("scrolling further changes the 3D tilt", JSON.stringify(tilesDown) !== JSON.stringify(tilesFurther))
check("scrolling back up restores the tilt", JSON.stringify(tilesDown) === JSON.stringify(tilesBack))
await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))

const nameBookmark = page.locator('main ul > li[id="name-1"] button[aria-label^="Bookmark"]')
await nameBookmark.click()
await page.goto(base + "saved/", { waitUntil: "networkidle" })
check("bookmarked name appears in /saved", (await page.locator("main").textContent())?.includes("Ar-Rahman") ?? false)

// desktop nav + header controls stay inside the viewport at the xl breakpoint
await page.setViewportSize({ width: 1280, height: 900 })
await page.goto(base, { waitUntil: "networkidle" })
const headerFit = await page.evaluate(() => {
  const theme = document.querySelector('button[aria-label*="theme" i]')
  const nav = document.querySelector('header nav[aria-label="Main navigation"]')
  return {
    docOverflow: document.documentElement.scrollWidth - window.innerWidth,
    themeRight: theme ? Math.round(theme.getBoundingClientRect().right) : -1,
    navOverflow: nav ? nav.scrollWidth - nav.clientWidth : -1,
  }
})
check(
  "desktop header fits at 1280px (theme button on screen)",
  headerFit.themeRight > 0 && headerFit.themeRight <= 1280 && headerFit.docOverflow <= 0 && headerFit.navOverflow <= 0,
  JSON.stringify(headerFit),
)

// theme toggle round-trip (checks client JS is alive)
await page.goto(base, { waitUntil: "networkidle" })
const themeBtn = page.locator('button[aria-label*="theme" i]').first()
if (await themeBtn.count()) {
  const before = await page.evaluate(() => document.documentElement.className)
  await themeBtn.click()
  await page.waitForTimeout(400)
  const after = await page.evaluate(() => document.documentElement.className)
  check("theme toggle changes the root class", before !== after)
} else {
  check("theme toggle present", false, "no button found")
}

check("no console/page errors across the run", errors.length === 0, errors.slice(0, 5).join(" | "))
if (warnings.length) {
  console.log(`\n  ${warnings.length} known prefetch misses (Next static-export quirk, non-fatal)`)
}

await browser.close()
server.close()

const failed = checks.filter((c) => !c.ok)
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`)
process.exit(failed.length ? 1 : 0)
