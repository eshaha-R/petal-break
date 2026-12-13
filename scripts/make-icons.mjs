// Renders the app icon (a pixel tulip on a pink tile) to SVG + PNGs using headless Chrome.
// Run with: node scripts/make-icons.mjs  (needs CHROME_PATH or /usr/bin/google-chrome)
import { writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const rows = [
  '................',
  '......o..o......',
  '....o.opo.o.....',
  '...opoppopo.....',
  '...opppppppo....',
  '...oppppPPPo....',
  '...oppwpPPPo....',
  '....opppPPo.....',
  '.....ooooo......',
  '..oo...oG.......',
  '.ogGo..oG..oo...',
  '..ogGo.oG.oGgo..',
  '...ogGooGoGgo...',
  '....ooGGGGoo....',
  '......oGGo......',
  '................',
]
const pal = { o: '#4a3a5c', p: '#f7b3cf', P: '#e98fb3', w: '#fffaf3', g: '#9fd8a8', G: '#5fae7c' }

function svg(pad, bg = '#fbe8a6', radius = 3) {
  const size = 16 + pad * 2
  let rects = ''
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (pal[ch]) rects += `<rect x="${x + pad}" y="${y + pad}" width="1" height="1" fill="${pal[ch]}"/>`
    }),
  )
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>${rects}</svg>`
}

writeFileSync('public/favicon.svg', svg(1, '#f8bdd3', 3))

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const page = await browser.newPage()
for (const [name, px, pad, radius] of [
  ['icon-192', 192, 1, 3],
  ['icon-512', 512, 1, 3],
  ['icon-maskable-512', 512, 5, 0],
]) {
  await page.setViewport({ width: px, height: px })
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${px}px;height:${px}px}</style>${svg(pad, '#f8bdd3', radius)}`)
  await page.screenshot({ path: `public/icons/${name}.png`, omitBackground: true })
}
await browser.close()
console.log('icons written')
