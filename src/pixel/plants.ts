import type { GameId } from '../games/types'
import { PixelCanvas, type PixelArt } from './canvas'
import { PAL } from './palette'

export const PLANT_W = 22
export const PLANT_H = 32
const BASE = PLANT_H - 2 // y of the soil line

function mound(c: PixelCanvas) {
  c.ellipse(11, BASE + 1, 4, 1.6, 's').set(11, BASE - 1, 'C').set(12, BASE - 1, 'c')
}

function sprout(c: PixelCanvas, x: number, leaf = 'g') {
  c.line(x, BASE, x, BASE - 3, 'j')
  c.ellipse(x - 1.6, BASE - 3.6, 1.7, 1, leaf).ellipse(x + 2.4, BASE - 3.6, 1.7, 1, leaf)
}

function drawLavender(c: PixelCanvas, stage: number) {
  if (stage === 1) return sprout(c, 11)
  const plan = [
    [],
    [],
    [{ x: 9, h: 7 }, { x: 13, h: 6 }],
    [{ x: 7, h: 10 }, { x: 11, h: 12 }, { x: 15, h: 10 }],
    [{ x: 5, h: 13 }, { x: 9, h: 16 }, { x: 13, h: 17 }, { x: 17, h: 13 }],
    [{ x: 3, h: 15 }, { x: 7, h: 19 }, { x: 11, h: 21 }, { x: 15, h: 19 }, { x: 19, h: 15 }],
  ][stage]
  for (const { x, h } of plan) {
    const top = BASE - h
    c.line(x, BASE - 2, x, top + 2, 'j')
    if (stage >= 3) {
      const spike = stage === 3 ? 3 : 6
      for (let k = 0; k < spike; k++) {
        c.set(x, top + k, k % 2 ? 'L' : 'l').set(x + 1, top + k, k % 2 ? 'l' : 'L')
      }
    }
  }
  // silvery foliage clump at the base
  const w = [0, 0, 4, 6, 8, 9.5][stage]
  c.ellipse(11, BASE, w, 2.6, 'g').recolor('g', 'G', (px, py) => py > BASE + 0.3 || (px * 7 + py) % 5 === 0)
}

function drawMint(c: PixelCanvas, stage: number) {
  if (stage === 1) return sprout(c, 11, 'm')
  const blobs = [
    [],
    [],
    [[11, BASE - 3, 3.6]],
    [[11, BASE - 5, 5], [7, BASE - 2, 3.2], [15, BASE - 2, 3.2]],
    [[11, BASE - 7, 5.6], [6, BASE - 3, 4.2], [16, BASE - 3, 4.2]],
    [[11, BASE - 9, 6.2], [5, BASE - 4, 4.8], [17, BASE - 4, 4.8], [11, BASE - 2, 5]],
  ][stage] as [number, number, number][]
  for (const [x, y, r] of blobs) {
    c.circle(x, y, r, 'm')
    // scalloped edge so the bush reads as clustered leaves, not a jelly
    for (const a of [-2.4, -1.57, -0.7]) c.circle(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.42, 'm')
  }
  for (const [x, y, r] of blobs) {
    c.recolor('m', 'M', (px, py) => (px - x) ** 2 + (py - y) ** 2 <= r * r && py > y + r * 0.45)
    c.set(x - r * 0.4, y - r * 0.4, 'x').set(x - r * 0.4 + 1, y - r * 0.4, 'x')
    // little leaf veins
    c.set(x + 1, y, 'M').set(x + 2, y - 1, 'M').set(x - 2, y + 1, 'M')
  }
  if (stage === 5) {
    ;[[11, BASE - 15], [6, BASE - 8], [16, BASE - 8], [13, BASE - 12]].forEach(([x, y]) =>
      c.set(x, y, 'w').set(x + 1, y, 'l').set(x, y - 1, 'l'),
    )
  }
}

function tulipHead(c: PixelCanvas, x: number, y: number) {
  c.fill('p', (px, py) => py >= y && ((px - x - 0.5) / 2.9) ** 2 + ((py - y) / 3) ** 2 <= 1)
  c.rect(x - 2, y - 2, 1, 2, 'p').rect(x, y - 3, 2, 3, 'p').rect(x + 3, y - 2, 1, 2, 'p')
  c.recolor('p', 'P', (px) => px > x + 1.6)
  c.set(x, y + 1, 'w')
}

function drawTulips(c: PixelCanvas, stage: number) {
  if (stage === 1) return sprout(c, 11)
  const stems = stage === 5 ? [8, 14] : [11]
  const h = [0, 0, 8, 13, 16, 18][stage]
  // long blade leaves
  c.fill('g', (x, y) => y < BASE + 1 && y > BASE - h * 0.7 && Math.abs(x - 6.5 - (BASE - y) * 0.15) < 1.3)
  c.fill('g', (x, y) => y < BASE + 1 && y > BASE - h * 0.6 && Math.abs(x - 15.5 + (BASE - y) * 0.15) < 1.3)
  stems.forEach((x, i) => {
    const top = BASE - h + (i ? 2 : 0)
    c.line(x, BASE, x, top, 'j')
    if (stage === 3) c.ellipse(x + 0.5, top, 1.5, 2, 'g').set(x, top - 1, 'p')
    if (stage >= 4) tulipHead(c, x, top)
  })
}

function sunflowerHead(c: PixelCanvas, x: number, y: number, r: number) {
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10
    c.ellipse(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, r * 0.5, r * 0.5, 'y')
  }
  c.recolor('y', 'Y', (px, py) => (px - x) * 0.6 + (py - y) > r * 0.5)
  c.circle(x, y, r * 0.62, 'n')
  c.recolor('n', 'N', (px, py) => (px + py) % 2 === 0 && (px - x) ** 2 + (py - y) ** 2 > r * r * 0.12)
}

function drawSunflowers(c: PixelCanvas, stage: number) {
  if (stage === 1) return sprout(c, 11)
  const h = [0, 0, 8, 14, 18, 21][stage]
  const top = BASE - h
  c.line(11, BASE, 11, top + 2, 'j').line(12, BASE, 12, top + 3, 'j')
  // heart-shaped leaves along the stem
  const leaves = stage >= 3 ? [BASE - 4, BASE - 9] : [BASE - 4]
  leaves.forEach((ly, i) => {
    c.ellipse(i % 2 ? 15.5 : 7.5, ly, 3.2, 1.7, 'g')
    c.recolor('g', 'G', (_, py) => py > ly + 0.4)
  })
  if (stage === 3) c.circle(11.5, top + 1, 2.4, 'g').set(11, top, 'y')
  if (stage === 4) sunflowerHead(c, 11.5, top + 1, 4)
  if (stage === 5) {
    sunflowerHead(c, 11.5, top + 1, 5.2)
    c.line(5, BASE, 5, BASE - 9, 'j')
    sunflowerHead(c, 5, BASE - 10, 2.6)
  }
}

const DRAWERS: Record<GameId, (c: PixelCanvas, stage: number) => void> = {
  fivePetals: drawLavender,
  leafHunt: drawMint,
  twinBlooms: drawTulips,
  peekABloom: drawSunflowers,
}

/**
 * Wilting is drawn with palette swaps (leaves go olive, petals go dusty) and a
 * gentle droop (the top of the plant leans and sags). The plant keeps its size:
 * nothing it has grown is ever taken away.
 */
const WILT_PALETTES: Record<string, string>[] = [
  {},
  { g: '#b5d49a', G: '#86b276', j: '#7fb27a', m: '#bfe0bf', M: '#7fb894' },
  {
    g: '#c9cf95', G: '#a1a86e', j: '#9aa66f', m: '#cdd8b4', M: '#9fae86', x: '#e6ecd4',
    p: '#e8c3cf', P: '#d0a3b4', l: '#cfc3e0', L: '#a99bc4', y: '#efdca0', Y: '#d6bb73',
  },
  {
    g: '#d3c993', G: '#ada368', j: '#a9a26c', m: '#d6d0aa', M: '#ada67c', x: '#eee8cf',
    p: '#e2c4c4', P: '#c8a6a8', l: '#d3c6d6', L: '#ad9fb3', y: '#e8d6a2', Y: '#c9b176',
    w: '#f5efe3', n: '#a8876b', N: '#86684f',
  },
]
const DROOP = [0, 0.06, 0.16, 0.26]

function droop(art: PixelArt, wilt: number): PixelArt {
  const k = DROOP[wilt]
  if (!k) return art
  const sag = wilt >= 2 ? 1 : 0
  const rows = Array.from({ length: art.h }, () => Array<string>(art.w).fill('.'))
  art.rows.forEach((row, y) => {
    const lift = BASE - y
    const dx = lift > 3 ? Math.round(lift * k) : 0
    const dy = lift > 8 ? sag + (wilt === 3 && lift > 14 ? 1 : 0) : 0
    ;[...row].forEach((ch, x) => {
      if (ch === '.') return
      const nx = x + dx
      const ny = y + dy
      if (nx >= 0 && nx < art.w && ny >= 0 && ny < art.h && rows[ny][nx] === '.') rows[ny][nx] = ch
    })
  })
  return { ...art, rows: rows.map((r) => r.join('')) }
}

const cache = new Map<string, PixelArt>()

export function plantArt(game: GameId, stage: number, wilt = 0): PixelArt {
  const key = `${game}:${stage}:${wilt}`
  let art = cache.get(key)
  if (!art) {
    const c = new PixelCanvas(PLANT_W, PLANT_H)
    if (stage === 0) mound(c)
    else DRAWERS[game](c, stage)
    c.outline('o', 'j')
    art = c.toArt({ ...PAL, ...WILT_PALETTES[wilt] })
    if (stage > 0) art = droop(art, wilt)
    cache.set(key, art)
  }
  return art
}
