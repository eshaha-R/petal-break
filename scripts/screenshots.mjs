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
    const b = [...document.querySelectorAll('button')].find((el) => el.textContent.includes(t))
    b?.click()
    return Boolean(b)
  }, text)
  if (!ok) throw new Error(`button not found: ${text}`)
  await sleep(200)
}
const today = () => page.evaluate(() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})

await page.goto(BASE, { waitUntil: 'networkidle0' })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle0' })
await shot('01-garden-day-one')

const key = await today()
const order = await page.evaluate(async (k) => (await import('/src/lib/session.ts')).dailyOrder(k), key)

await clickText('START')
let n = 0
for (const game of order) {
  n++
  await shot(`0${n + 1}a-intro-${game}`)
  await clickText('PLAY')

  if (game === 'fivePetals') {
    const answer = await page.evaluate(async (k) => (await import('/src/games/fivePetals/logic.ts')).dailyAnswer(k), key)
    for (const w of ['crane', 'ghost', answer]) {
      await page.keyboard.type(w)
      await page.keyboard.press('Enter')
      await sleep(150)
      if (w === 'ghost') await shot(`0${n + 1}b-five-petals-playing`)
    }
    await shot(`0${n + 1}c-five-petals-solved`)
  }

  if (game === 'leafHunt') {
    const puzzle = await page.evaluate(async (k) => (await import('/src/games/leafHunt/generator.ts')).dailyLeafHunt(k), key)
    const drag = async (cells) => {
      const box = await (await page.$('.lh-board')).boundingBox()
      const cs = box.width / 8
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
    for (const [i, p] of puzzle.placements.entries()) {
      if (i === 4) await shot(`0${n + 1}b-leaf-hunt-playing`)
      await drag(p.cells)
    }
    await shot(`0${n + 1}c-leaf-hunt-solved`)
  }

  if (game === 'twinBlooms') {
    const deck = await page.evaluate(async (k) => (await import('/src/games/twinBlooms/deck.ts')).dailyDeck(k), key)
    const cards = await page.$$('.tb-card')
    const byIcon = new Map()
    deck.forEach((c) => byIcon.set(c.icon, [...(byIcon.get(c.icon) ?? []), c.id]))
    const pairs = [...byIcon.values()]
    // one honest miss first, then the pairs
    await cards[pairs[0][0]].click()
    await cards[pairs[1][0]].click()
    await sleep(1000)
    for (const [i, [a, b]] of pairs.entries()) {
      if (i === 5) {
        await cards[a].click()
        await shot(`0${n + 1}b-twin-blooms-playing`)
        await cards[b].click()
        continue
      }
      await cards[a].click()
      await cards[b].click()
      await sleep(80)
    }
    await shot(`0${n + 1}c-twin-blooms-solved`)
  }

  await clickText('CONTINUE')
  await shot(`0${n + 1}d-result-${game}`)
  if (n < order.length) await clickText('NEXT')
}
await clickText('FINISH')
await shot('06-done')
await clickText('BACK TO MY GARDEN')
await shot('07-garden-resting')

// A garden that has been tended for a couple of weeks
await page.evaluate((k) => {
  const days = {}
  const base = new Date(k)
  for (let i = 1; i <= 14; i++) {
    const d = new Date(base)
    d.setDate(base.getDate() - i)
    const dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const games = { fivePetals: { status: 'done' } }
    if (i % 3 !== 0) games.twinBlooms = { status: 'done' }
    if (i % 2 === 0) games.leafHunt = { status: 'done' }
    days[dk] = { order: ['fivePetals', 'leafHunt', 'twinBlooms'], games, sessionDone: Object.keys(games).length === 3 }
  }
  const save = JSON.parse(localStorage.getItem('petal-break:v1'))
  save.days = { ...days, ...save.days }
  localStorage.setItem('petal-break:v1', JSON.stringify(save))
}, key)
await page.reload({ waitUntil: 'networkidle0' })
await shot('08-garden-grown')
await clickText('FIVE PETALS')
await shot('09-plot-card')
await clickText('WEEK')
await shot('10-week')

// Desktop framing
await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 })
await page.evaluate(() => document.querySelector('.heart-btn').click())
await shot('11-desktop')

console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no console errors')
await browser.close()
