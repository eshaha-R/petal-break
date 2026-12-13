import { mulberry32 } from '../lib/rng'
import { PixelCanvas, type PixelArt } from './canvas'
import { PAL } from './palette'

export const SCENE_W = 160
export const SCENE_H = 150

/** Where each raised bed sits in scene pixels. Used by the HTML overlay for tap targets. */
export const BEDS = [
  { x: 4, y: 104, w: 35, h: 12 },
  { x: 43, y: 104, w: 35, h: 12 },
  { x: 82, y: 104, w: 35, h: 12 },
  { x: 121, y: 104, w: 35, h: 12 },
] as const
export const PATIO_Y = 124

const SCENE_PAL = {
  ...PAL,
  1: '#cbb9f0', // sky bands, top to horizon
  2: '#dcc3ef',
  3: '#ecccec',
  4: '#f8d6e4',
  5: '#fde3dd',
  h: '#d4c0ea', // far hills
  H: '#c4addf',
  f: '#fff4e4', // fence
  F: '#e5cfb6',
  q: '#c4e6b5', // grass
  Q: '#b0d9a2',
  t: '#f6c5d5', // patio tiles
  T: '#fff1e2',
  u: '#dca981', // bed wood
  U: '#bd8a66',
  v: '#ecc49f',
} as const

/** Cherry blossom tree; `stage` (0-5) adds deeper-pink blossom clusters. */
function drawTree(c: PixelCanvas, cx: number, top: number, stage: number, seed: number) {
  const rng = mulberry32(seed)
  // trunk with a fork
  c.rect(cx - 3, top + 30, 6, 40, 'n').rect(cx - 3, top + 30, 2, 40, 'N')
  c.line(cx, top + 34, cx - 9, top + 24, 'n').line(cx + 1, top + 36, cx + 10, top + 26, 'n')
  const blobs: [number, number, number][] = [
    [cx, top + 14, 13], [cx - 13, top + 21, 10], [cx + 13, top + 20, 11],
    [cx - 6, top + 6, 9], [cx + 8, top + 7, 9], [cx, top + 27, 9],
    [cx - 20, top + 28, 6], [cx + 21, top + 28, 6],
  ]
  for (const [x, y, r] of blobs) c.circle(x, y, r, 'p')
  // soft shading underneath and a lighter crown, dithered only along the seams
  c.recolor('p', 'P', (x, y) => y > top + 24 + Math.sin(x / 3) * 1.5 || (y > top + 21 && (x + y) % 2 === 0))
  c.recolor('p', 'e', (x, y) => y < top + 8 + Math.sin(x / 4) * 1.5 || (y < top + 11 && (x + y) % 2 === 0))
  const clusters = 6 + stage * 7
  for (let i = 0; i < clusters; i++) {
    const [bx, by, br] = blobs[Math.floor(rng() * blobs.length)]
    const a = rng() * Math.PI * 2
    const d = rng() * (br - 2)
    const x = bx + Math.cos(a) * d
    const y = by + Math.sin(a) * d
    if (c.get(Math.round(x), Math.round(y)) === '.') continue
    c.set(x, y, 'R').set(x + 1, y, 'r').set(x, y + 1, 'r')
  }
}

function drawCloud(c: PixelCanvas, x: number, y: number, s: number) {
  c.circle(x, y, 4 * s, 'w').circle(x + 6 * s, y - 2 * s, 5 * s, 'w').circle(x + 12 * s, y, 4 * s, 'w')
  c.rect(x, y, 12 * s, 4 * s, 'w')
}

const cache = new Map<number, PixelArt>()

/** The static garden backdrop (everything except the plants). */
export function sceneArt(treeStage: number): PixelArt {
  const hit = cache.get(treeStage)
  if (hit) return hit
  const c = new PixelCanvas(SCENE_W, SCENE_H)
  const rng = mulberry32(0x9a2d3)

  // sky: banded gradient with a checker dither at each seam
  const bands = ['1', '2', '3', '4', '5']
  for (let y = 0; y < 70; y++) {
    const t = (y / 70) * bands.length
    const i = Math.min(bands.length - 1, Math.floor(t))
    for (let x = 0; x < SCENE_W; x++) {
      const nearSeam = t - i > 0.82 && i < bands.length - 1 && (x + y) % 2 === 0
      c.set(x, y, nearSeam ? bands[i + 1] : bands[i])
    }
  }
  // sun and clouds
  c.circle(104, 18, 7, 'y').recolor('y', 'Y', (x, y) => x + y > 126)
  drawCloud(c, 20, 18, 1)
  drawCloud(c, 56, 9, 0.8)
  drawCloud(c, 138, 34, 0.6)

  // far hills
  c.fill('h', (x, y) => y > 52 + Math.sin(x / 13) * 4 + Math.sin(x / 5) * 1.5 && y < 72)
  c.recolor('h', 'H', (x, y) => y > 60 + Math.sin(x / 9) * 3)

  // grass
  c.rect(0, 68, SCENE_W, SCENE_H - 68, 'q')
  for (let i = 0; i < 420; i++) {
    const x = Math.floor(rng() * SCENE_W)
    const y = 70 + Math.floor(rng() * (SCENE_H - 70))
    c.set(x, y, 'Q')
  }

  // picket fence
  for (let x = 2; x < SCENE_W; x += 7) {
    c.rect(x, 58, 4, 14, 'f').set(x, 58, '.').set(x + 3, 58, '.').rect(x + 3, 59, 1, 13, 'F')
  }
  c.rect(0, 62, SCENE_W, 2, 'f').rect(0, 68, SCENE_W, 2, 'f').rect(0, 64, SCENE_W, 1, 'F').rect(0, 70, SCENE_W, 1, 'F')

  // cherry trees, behind the beds
  drawTree(c, 18, 4, treeStage, 11)
  drawTree(c, 142, 8, treeStage, 23)

  // little flowers in the grass
  const tuftColors = ['w', 'y', 'l', 'p']
  for (let i = 0; i < 26; i++) {
    const x = 4 + Math.floor(rng() * (SCENE_W - 8))
    const y = 78 + Math.floor(rng() * 22)
    c.set(x, y, tuftColors[i % 4]).set(x, y + 1, 'G')
  }

  // patio: two rows of offset checker tiles
  for (let y = PATIO_Y; y < SCENE_H; y++)
    for (let x = 0; x < SCENE_W; x++) {
      const tile = (Math.floor(x / 8) + Math.floor((y - PATIO_Y) / 8)) % 2
      c.set(x, y, tile ? 't' : 'T')
    }
  c.rect(0, PATIO_Y, SCENE_W, 1, 'F')

  // raised beds
  for (const b of BEDS) {
    c.rect(b.x, b.y, b.w, b.h, 'u')
    c.rect(b.x + 2, b.y + 2, b.w - 4, 3, 's').rect(b.x + 2, b.y + 4, b.w - 4, 1, 'S')
    c.rect(b.x, b.y, b.w, 1, 'v').rect(b.x, b.y + b.h - 1, b.w, 1, 'U')
    for (let x = b.x + 9; x < b.x + b.w - 4; x += 9) c.rect(x, b.y + 6, 1, b.h - 7, 'U')
    c.rect(b.x - 1, b.y - 1, 1, b.h + 1, 'U').rect(b.x + b.w, b.y - 1, 1, b.h + 1, 'U')
  }

  const art = c.toArt(SCENE_PAL)
  cache.set(treeStage, art)
  return art
}
