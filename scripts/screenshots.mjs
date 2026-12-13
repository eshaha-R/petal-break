// End-to-end walkthrough that also captures README screenshots.
// Usage: npm run dev (in another terminal), then: node scripts/screenshots.mjs [baseUrl]
import puppeteer from 'puppeteer-core'

const BASE = process.argv[2] ?? 'http://localhost:5173/'
const OUT = 'docs/screenshots'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--font-render-hinting=none'],
})
const page = await browser.newPage()
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: false })
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

const shot = async (name) => {
  await sleep(250)
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log('saved', name)
}
const clickText = async (text) => {
  const ok = await page.evaluate((t) => {
    const b = [...document.querySelectorAll('button')].find((el) => el.textContent.includes(t) && !el.disabled)
    b?.click()
    return Boolean(b)
  }, text)
  if (!ok) throw new Error(`button not found: ${text}`)
  await sleep(250)
}
const scrollScreen = (y) => page.evaluate((top) => document.getElementById('screen').scrollTo({ top }), y)
const d0 = new Date()
const today = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`

/** Run `src` (a function body with `save` and `arg` in scope) against the stored save. */
const editSave = (src, arg) =>
  page.evaluate(
    (body, a) => {
      const save = JSON.parse(localStorage.getItem('petal-break:v2'))
      new Function('save', 'arg', body)(save, a)
      localStorage.setItem('petal-break:v2', JSON.stringify(save))
    },
    src,
    arg,
  )

await page.goto(BASE, { waitUntil: 'networkidle0' })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle0' })
await shot('01-garden-day-one')

// ---- break 1: Peek-a-Bloom, then Leaf Hunt ------------------------------------
await clickText('TAKE A BREAK')
await shot('02-pick-a-game')
await clickText('Peek-a-Bloom')
await shot('03a-intro-peek-a-bloom')
await clickText('PLAY')
const scene = await page.evaluate(async (k) => {
  const m = await import('/src/games/peekABloom/scene.ts')
  const s = m.dailyScene(k, 0)
  return { targets: s.targets.map((t) => ({ x: t.x, y: t.y })), W: m.SCENE_W, H: m.SCENE_H, I: m.ICON }
}, today)
const tapScene = async (x, y) => {
  const box = await (await page.$('.pb-scene')).boundingBox()
  await page.mouse.click(box.x + (x / scene.W) * box.width, box.y + (y / scene.H) * box.height)
  await sleep(120)
}
for (const [i, t] of scene.targets.entries()) {
  if (i === 3) await shot('03b-peek-a-bloom-playing')
  await tapScene(t.x + scene.I / 2, t.y + scene.I / 2)
}
await shot('03c-peek-a-bloom-solved')
await clickText('CONTINUE')
await shot('03d-result-perfect')
await clickText('ONE MORE GAME')
await clickText('Leaf Hunt')
await clickText('PLAY')
const puzzle = await page.evaluate(async (k) => (await import('/src/games/leafHunt/generator.ts')).dailyLeafHunt(k, 0), today)
const drag = async (cells) => {
  const box = await (await page.$('.lh-board')).boundingBox()
  const cs = box.width / puzzle.size
  const pt = ([r, c]) => [box.x + (c + 0.5) * cs, box.y + (r + 0.5) * cs]
  const [x1, y1] = pt(cells[0])
  const [x2, y2] = pt(cells[cells.length - 1])
  await page.mouse.move(x1, y1)
  await page.mouse.down()
  await page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 })
  await page.mouse.move(x2, y2, { steps: 4 })
  await page.mouse.up()
  await sleep(120)
}
await shot('04a-leaf-hunt-start')
for (const [i, p] of puzzle.placements.entries()) {
  if (i === 5) await shot('04b-leaf-hunt-playing')
  await drag(p.cells)
}
// a second pass catches any drag the page was not ready for
for (const p of puzzle.placements) {
  const found = await page.evaluate((w) => [...document.querySelectorAll('.lh-words li.found')].some((li) => li.textContent.startsWith(w)), p.word)
  if (!found) await drag(p.cells)
}
await shot('04c-leaf-hunt-solved')
await clickText('CONTINUE')
await clickText('END MY BREAK')
await shot('05-done')
await clickText('BACK TO MY GARDEN')
await shot('06-garden-waiting')

// ---- break 2 (gap switched off for the walkthrough): Five Petals + Twin Blooms
await editSave('save.settings = { minGapMinutes: 0 }')
await page.reload({ waitUntil: 'networkidle0' })
await clickText('TAKE A BREAK')
await clickText('Five Petals')
await clickText('PLAY')
const answer = await page.evaluate(async (k) => (await import('/src/games/fivePetals/logic.ts')).dailyAnswer(k, 1), today)
for (const w of ['crane', 'ghost', answer]) {
  await page.keyboard.type(w)
  await page.keyboard.press('Enter')
  await sleep(150)
  if (w === 'ghost') await shot('07-five-petals-playing')
}
await clickText('CONTINUE')
await clickText('ONE MORE GAME')
await clickText('Twin Blooms')
await clickText('PLAY')
const deck = await page.evaluate(async (k) => (await import('/src/games/twinBlooms/deck.ts')).dailyDeck(k, 1), today)
const cards = await page.$$('.tb-card')
const byIcon = new Map()
deck.forEach((c) => byIcon.set(c.icon, [...(byIcon.get(c.icon) ?? []), c.id]))
const pairs = [...byIcon.values()]
for (const [i, [a, b]] of pairs.entries()) {
  if (i === 5) {
    await cards[a].click()
    await shot('08-twin-blooms-playing')
    await cards[b].click()
    continue
  }
  await cards[a].click()
  await cards[b].click()
  await sleep(80)
}
await clickText('CONTINUE')
await clickText('END MY BREAK')

// ---- a garden tended for two weeks, optionally left alone for `gap` days ----
const HISTORY = `
  const [days, gap] = arg
  const games = ['fivePetals', 'leafHunt', 'peekABloom', 'twinBlooms']
  const base = new Date()
  for (let i = gap + 1; i <= gap + days; i++) {
    const d = new Date(base); d.setDate(base.getDate() - i)
    const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    const breaks = []
    for (let b = 0; b < (i % 4 === 0 ? 2 : 3); b++) {
      const picks = [games[(i + b) % 4], games[(i + b + 1 + (i % 2)) % 4]]
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9 + b * 4).getTime()
      breaks.push({ id: 'h' + i + '-' + b, index: b, startedAt: start, endedAt: start + 300000, picks,
        games: Object.fromEntries(picks.map((g) => [g, { status: 'done', summary: { won: true, headline: '' } }])) })
    }
    save.days[k] = { breaks, screenMinutes: [45, 90, 150, 15][i % 4] }
  }
  save.fertiliserEarned['perfect:demo'] = { at: 0, reason: 'perfect' }
  save.fertiliserEarned['rest:demo'] = { at: 0, reason: 'rest' }`

await editSave(HISTORY, [14, 0])
await page.reload({ waitUntil: 'networkidle0' })
await shot('09-garden-grown')
await clickText('SUNFLOWERS')
await shot('10-plot-card-fertiliser')

// the same kind of garden after five days away: drooping, not dead
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle0' })
await editSave(HISTORY, [14, 5])
await page.reload({ waitUntil: 'networkidle0' })
await shot('11-garden-wilting')
await scrollScreen(430)
await shot('12-feed-check-in')

await clickText('WEEK')
await shot('13-week')
await clickText('MORE')
await shot('14-more-sync')
await page.evaluate(() => document.querySelector('.transfer').setAttribute('open', ''))
await scrollScreen(280)
await shot('15-transfer-code')

await page.evaluate(() => document.querySelector('.heart-btn').click())
await sleep(200)
await clickText('PHONE-DOWN REST')
await clickText('START')
await sleep(1200)
await shot('16-phone-down-rest')
await page.mouse.click(200, 300)
await sleep(300)

// Desktop framing
await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 })
await page.evaluate(() => document.querySelector('.heart-btn').click())
await shot('17-desktop')

console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no console errors')
await browser.close()
