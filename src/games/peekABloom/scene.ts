import { dayNumber } from '../../lib/date'
import { randInt, rngFor, shuffle, type Rng } from '../../lib/rng'
import { PixelCanvas, type PixelArt } from '../../pixel/canvas'
import { ICON_FAMILY, ICON_LABELS, ICON_NAMES, iconArt, type IconName } from '../../pixel/icons'
import { PAL } from '../../pixel/palette'

export const SCENE_W = 128
export const SCENE_H = 152
export const ICON = 16
export const TARGETS = 6
export const DECOYS = 34
/** How close (in scene pixels) a tap must land to an object's centre. */
export const HIT_RADIUS = 8

/** Colour families an icon can be recoloured into, with their light and dark keys. */
export const FAMILIES = ['r', 'y', 'g', 'p', 'l', 'b', 'm'] as const
export type Family = (typeof FAMILIES)[number]
export const FAMILY_NAMES: Record<Family, string> = {
  r: 'red', y: 'yellow', g: 'green', p: 'pink', l: 'purple', b: 'blue', m: 'mint',
}

export interface SceneItem {
  icon: IconName
  /** Recolour family, or null for icons that keep their own colours. */
  tint: Family | null
  x: number
  y: number
  flip: boolean
}

export interface HiddenScene {
  backdrop: Backdrop
  art: PixelArt
  targets: SceneItem[]
  items: SceneItem[]
}

export type Backdrop = 'attic' | 'picnic' | 'shelves'
const BACKDROPS: Backdrop[] = ['attic', 'picnic', 'shelves']
export const BACKDROP_NAMES: Record<Backdrop, string> = {
  attic: 'Cosy attic',
  picnic: 'Picnic blanket',
  shelves: 'Toy shelves',
}

const SCENE_PAL = {
  ...PAL,
  a: '#f4e1d2', // wallpaper
  A: '#ecd2c3',
  d: '#d9b48f', // floorboards
  D: '#c49a76',
  f: '#cfe8f7', // window glass
  F: '#fff6ea',
  h: '#c9e8b8', // lawn
  H: '#b6dca5',
  i: '#fbd3df', // blanket check
  I: '#fff3f6',
  t: '#e9c9a6', // shelf wood
  T: '#cfa985',
  u: '#f5ead8', // shelf back
  U: '#ebdcc4',
}

export function itemKey(it: Pick<SceneItem, 'icon' | 'tint'>): string {
  return `${it.icon}:${it.tint ?? '-'}`
}

export function itemLabel(it: Pick<SceneItem, 'icon' | 'tint'>): string {
  return it.tint && it.tint !== ICON_FAMILY[it.icon] ? `${FAMILY_NAMES[it.tint]} ${ICON_LABELS[it.icon]}` : ICON_LABELS[it.icon]
}

/** Map an icon's own colour family onto another one (light and dark keys). */
export function tintMap(icon: IconName, tint: Family | null): Record<string, string> {
  const from = ICON_FAMILY[icon]
  if (!from || !tint || from === tint) return {}
  return { [from]: tint, [from.toUpperCase()]: tint.toUpperCase() }
}

export function tintedArt(it: Pick<SceneItem, 'icon' | 'tint'>): PixelArt {
  const art = iconArt(it.icon)
  const map = tintMap(it.icon, it.tint)
  return { ...art, rows: art.rows.map((row) => [...row].map((ch) => map[ch] ?? ch).join('')) }
}

function stampItem(c: PixelCanvas, it: SceneItem) {
  const art = tintedArt(it)
  art.rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== '.') c.set(it.x + (it.flip ? ICON - 1 - x : x), it.y + y, ch)
    }),
  )
}

function drawBackdrop(c: PixelCanvas, kind: Backdrop, rng: Rng) {
  if (kind === 'attic') {
    c.fill('a', (_, y) => y < 92)
    c.fill('A', (x, y) => y < 92 && Math.floor(x / 6) % 2 === 0)
    // round window
    c.circle(96, 26, 15, 'F').circle(96, 26, 12, 'f').rect(95, 13, 2, 26, 'F').rect(83, 25, 26, 2, 'F')
    // floorboards
    c.rect(0, 92, SCENE_W, SCENE_H - 92, 'd')
    for (let y = 92; y < SCENE_H; y += 9) c.rect(0, y, SCENE_W, 1, 'D')
    for (let y = 92; y < SCENE_H; y += 9) {
      const off = randInt(rng, 30)
      for (let x = off; x < SCENE_W; x += 34) c.rect(x, y, 1, 9, 'D')
    }
    // a rug
    c.ellipse(64, 124, 50, 18, 'i').ellipse(64, 124, 44, 14, 'I').ellipse(64, 124, 36, 10, 'i')
  } else if (kind === 'picnic') {
    c.rect(0, 0, SCENE_W, SCENE_H, 'h')
    for (let i = 0; i < 260; i++) c.set(randInt(rng, SCENE_W), randInt(rng, SCENE_H), 'H')
    // checked blanket
    for (let y = 18; y < 140; y++)
      for (let x = 10; x < 118; x++) {
        const check = (Math.floor((x - 10) / 9) + Math.floor((y - 18) / 9)) % 2
        c.set(x, y, check ? 'i' : 'I')
      }
    c.rect(10, 18, 108, 1, 'P').rect(10, 139, 108, 1, 'P')
  } else {
    c.rect(0, 0, SCENE_W, SCENE_H, 'u')
    c.fill('U', (x, y) => (x + y) % 7 === 0)
    for (const y of [44, 92, 140]) c.rect(0, y, SCENE_W, 5, 't').rect(0, y + 4, SCENE_W, 1, 'T')
    c.rect(0, 0, 4, SCENE_H, 't').rect(SCENE_W - 4, 0, 4, SCENE_H, 't')
  }
}

const dist2 = (a: SceneItem, b: SceneItem) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2

/**
 * Builds one hidden-object scene. Targets are (icon, colour) pairs that appear exactly
 * once; decoys reuse the same shapes in other colours and other icons in any colour,
 * so the player has to match both shape and colour. Objects may overlap a little,
 * but every target keeps its centre clear so it can always be found.
 */
export function buildScene(rng: Rng, backdrop: Backdrop): HiddenScene {
  const c = new PixelCanvas(SCENE_W, SCENE_H)
  drawBackdrop(c, backdrop, rng)

  const tintable = ICON_NAMES.filter((n) => ICON_FAMILY[n])
  const pickTint = (icon: IconName): Family | null => (ICON_FAMILY[icon] ? FAMILIES[randInt(rng, FAMILIES.length)] : null)

  // targets: distinct shapes, each with a colour
  const targetIcons = shuffle(ICON_NAMES, rng).slice(0, TARGETS)
  const targetKinds = targetIcons.map((icon) => ({ icon, tint: pickTint(icon) }))
  const taken = new Set(targetKinds.map(itemKey))

  // decoys: half are look-alikes of the targets in a different colour
  const decoyKinds: { icon: IconName; tint: Family | null }[] = []
  while (decoyKinds.length < DECOYS) {
    const lookalike = decoyKinds.length % 2 === 0
    const pool = lookalike ? targetIcons.filter((i) => ICON_FAMILY[i]) : ICON_NAMES
    const icon = (pool.length ? pool : tintable)[randInt(rng, (pool.length ? pool : tintable).length)]
    const kind = { icon, tint: pickTint(icon) }
    if (!taken.has(itemKey(kind))) decoyKinds.push(kind)
  }

  const items: SceneItem[] = []
  const targets: SceneItem[] = []
  const spots = (kind: { icon: IconName; tint: Family | null }, isTarget: boolean): SceneItem | null => {
    for (let t = 0; t < 400; t++) {
      const it: SceneItem = {
        ...kind,
        x: 1 + randInt(rng, SCENE_W - ICON - 2),
        y: 1 + randInt(rng, SCENE_H - ICON - 2),
        flip: rng() < 0.5,
      }
      const ok = items.every((o) => {
        const d = dist2(o, it)
        const isT = isTarget || targets.includes(o)
        return d >= (isT ? 13 * 13 : 10 * 10)
      })
      if (ok) return it
    }
    return null
  }

  for (const kind of targetKinds) {
    const it = spots(kind, true)
    if (!it) throw new Error('could not place target')
    items.push(it)
    targets.push(it)
  }
  for (const kind of decoyKinds) {
    const it = spots(kind, false)
    if (it) items.push(it)
  }

  // draw in a shuffled order, so targets are sometimes tucked under neighbours
  for (const it of shuffle(items, rng)) stampItem(c, it)
  return { backdrop, art: c.toArt(SCENE_PAL), targets, items }
}

/** The scene for one break: same date and break index give the same scene. */
export function dailyScene(dateKey: string, round = 0): HiddenScene {
  const rng = rngFor(dateKey, `peek-a-bloom#${round}`)
  const backdrop = BACKDROPS[(((dayNumber(dateKey) * 3 + round) % 3) + 3) % 3]
  return buildScene(rng, backdrop)
}

/** Index of the unfound target under a tap, or -1. */
export function hitTarget(scene: HiddenScene, x: number, y: number, found: readonly number[]): number {
  let best = -1
  let bestD = HIT_RADIUS * HIT_RADIUS
  scene.targets.forEach((t, i) => {
    if (found.includes(i)) return
    const d = (t.x + ICON / 2 - x) ** 2 + (t.y + ICON / 2 - y) ** 2
    if (d <= bestD) {
      best = i
      bestD = d
    }
  })
  return best
}
