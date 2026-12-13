import { PixelCanvas, type PixelArt } from './canvas'
import { PAL } from './palette'

export const ICON_NAMES = [
  'heart', 'star', 'moon', 'cloud', 'flower', 'strawberry',
  'mushroom', 'cherry', 'leaf', 'bunny', 'teacup',
  'key', 'bell', 'sock', 'bow', 'gift', 'button', 'snail', 'acorn',
] as const
export type IconName = (typeof ICON_NAMES)[number]

const SIZE = 16

function inPolygon(x: number, y: number, pts: [number, number][]): boolean {
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

const DRAW: Record<IconName, (c: PixelCanvas) => void> = {
  heart: (c) => {
    c.fill('r', (x, y) => {
      const u = (x - 8) / 5.9
      const v = -(y - 7.8) / 5.9
      return (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0
    })
    c.recolor('r', 'R', (x, y) => x + y > 19)
    c.circle(5, 5.2, 1.3, 'w')
  },
  star: (c) => {
    const pts: [number, number][] = []
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const r = i % 2 === 0 ? 7.2 : 3.1
      pts.push([8 + Math.cos(a) * r, 8.8 + Math.sin(a) * r])
    }
    c.fill('y', (x, y) => inPolygon(x, y, pts))
    c.recolor('y', 'Y', (_, y) => y > 11)
    c.set(6, 7, 'w').set(7, 6, 'w')
  },
  moon: (c) => {
    c.fill('y', (x, y) => (x - 8) ** 2 + (y - 8) ** 2 <= 42 && (x - 11.2) ** 2 + (y - 5.8) ** 2 > 30)
    c.recolor('y', 'Y', (x, y) => y > 11 && x > 6)
    c.set(12, 11, 'y').set(13, 13, 'w')
  },
  cloud: (c) => {
    c.circle(5.5, 9.5, 3, 'w').circle(9.2, 7, 3.9, 'w').circle(12.4, 10, 2.6, 'w').rect(4, 9, 9, 4, 'w')
    c.recolor('w', 'b', (_, y) => y > 11.5)
  },
  flower: (c) => {
    c.line(8, 9, 8, 15, 'G')
    c.ellipse(10.6, 13, 2.3, 1.2, 'g')
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5
      c.circle(8 + Math.cos(a) * 3, 6.5 + Math.sin(a) * 3, 2.2, 'p')
    }
    c.recolor('p', 'P', (x, y) => x + y > 17)
    c.circle(8, 6.5, 1.6, 'y')
  },
  strawberry: (c) => {
    c.ellipse(8, 8.5, 5.6, 4.4, 'r')
    c.fill('r', (x, y) => inPolygon(x, y, [[2.6, 8.5], [13.4, 8.5], [8, 15.6]]))
    c.recolor('r', 'R', (x, y) => x > 9.5 && y > 9)
    ;[[5, 8], [8, 7], [11, 8], [6, 11], [10, 11], [8, 13]].forEach(([x, y]) => c.set(x, y, 'y'))
    c.ellipse(6, 4, 2, 1, 'g').ellipse(10, 4, 2, 1, 'g').rect(7, 2, 2, 3, 'G')
  },
  mushroom: (c) => {
    c.fill('r', (x, y) => y <= 9 && ((x - 8) / 7) ** 2 + ((y - 9) / 6.5) ** 2 <= 1)
    c.recolor('r', 'R', (x, y) => y > 7.5 && x > 9)
    c.circle(5, 5.5, 1.4, 'w').circle(10.3, 4.2, 1.1, 'w').circle(11.8, 7.3, 0.9, 'w')
    c.rect(6, 9, 4, 5, 'c').rect(5, 13, 6, 1, 'c').recolor('c', 'C', (x) => x > 9)
    c.set(7, 11, 'k').set(9, 11, 'k')
  },
  cherry: (c) => {
    c.line(5, 9, 9, 3, 'G').line(11, 9, 9, 3, 'G')
    c.ellipse(11.5, 2.8, 2.6, 1.2, 'g')
    c.circle(5, 11.5, 2.9, 'r').circle(11, 12, 2.9, 'r')
    c.recolor('r', 'R', (x, y) => (x > 6 && x < 8) || (x > 12 && y > 12))
    c.set(4, 10, 'w').set(10, 11, 'w')
  },
  leaf: (c) => {
    const a = Math.PI / 4
    c.fill('g', (x, y) => {
      const u = ((x - 8) * Math.cos(a) + (y - 8) * Math.sin(a)) / 6.6
      const v = (-(x - 8) * Math.sin(a) + (y - 8) * Math.cos(a)) / 3.4
      return u * u + v * v <= 1
    })
    c.recolor('g', 'G', (x, y) => y - x > 0.5)
    c.line(4, 12, 11, 5, 'M').line(2, 14, 4, 12, 'G')
  },
  bunny: (c) => {
    c.ellipse(5.6, 5, 1.6, 3.8, 'w').ellipse(10.4, 5, 1.6, 3.8, 'w')
    c.ellipse(5.6, 5.3, 0.7, 2.6, 'p').ellipse(10.4, 5.3, 0.7, 2.6, 'p')
    c.ellipse(8, 11, 5.6, 4.2, 'w')
    c.set(6, 10, 'k').set(10, 10, 'k').set(8, 12, 'P')
    c.set(4, 12, 'p').set(12, 12, 'p')
  },
  teacup: (c) => {
    c.ellipse(8, 14, 6.6, 1.4, 'l')
    c.rect(3, 7, 10, 4, 'b')
    c.ellipse(7.5, 11, 4.5, 2.4, 'b')
    c.fill('b', (x, y) => {
      const d = (x - 13) ** 2 + (y - 9) ** 2
      return d <= 5.5 && d >= 1.6
    })
    c.recolor('b', 'B', (x) => x > 10.5)
    c.rect(4, 6, 8, 1, 'c')
    c.set(6, 3, 'b').set(7, 2, 'b').set(9, 4, 'b').set(10, 3, 'b')
  },
  key: (c) => {
    c.fill('y', (x, y) => {
      const d = (x - 5) ** 2 + (y - 5.5) ** 2
      return d <= 12 && d >= 2.6
    })
    c.rect(7, 5, 7, 2, 'y').rect(11, 7, 1, 3, 'y').rect(13, 7, 1, 2, 'y')
    c.recolor('y', 'Y', (_, y) => y > 6.5)
  },
  bell: (c) => {
    c.fill('y', (x, y) => y >= 3 && y <= 12.5 && Math.abs(x - 8) <= 2.2 + (y - 3) * 0.42)
    c.rect(2, 12, 12, 1, 'y').rect(7, 1, 2, 2, 'Y')
    c.recolor('y', 'Y', (x) => x > 9.5)
    c.circle(8, 13.8, 1.2, 'C')
    c.set(6, 5, 'w').set(6, 6, 'w')
  },
  sock: (c) => {
    c.rect(5, 2, 5, 9, 'b')
    c.fill('b', (x, y) => ((x - 8) / 5.5) ** 2 + ((y - 12) / 3) ** 2 <= 1 && x > 4)
    c.rect(5, 2, 5, 2, 'w')
    c.recolor('b', 'B', (_, y) => y > 6 && y < 8)
    c.set(12, 12, 'B').set(12, 13, 'B')
  },
  bow: (c) => {
    c.fill('p', (x, y) => inPolygon(x, y, [[8, 8], [2, 3.5], [2, 12.5]]))
    c.fill('p', (x, y) => inPolygon(x, y, [[8, 8], [14, 3.5], [14, 12.5]]))
    c.recolor('p', 'P', (x) => x < 4 || x > 12)
    c.circle(8, 8, 2, 'P').set(7, 7, 'w')
  },
  gift: (c) => {
    c.rect(2, 6, 12, 9, 'l').rect(2, 6, 12, 2, 'L')
    c.rect(7, 6, 2, 9, 'y')
    c.rect(2, 9, 12, 1, 'y')
    c.circle(6, 4, 1.8, 'y').circle(10, 4, 1.8, 'y').set(8, 5, 'Y')
  },
  button: (c) => {
    c.circle(8, 8, 6.2, 'm')
    c.recolor('m', 'M', (x, y) => x + y > 18)
    c.fill('M', (x, y) => {
      const d = (x - 8) ** 2 + (y - 8) ** 2
      return d <= 17 && d >= 12
    })
    ;[[6, 6], [10, 6], [6, 10], [10, 10]].forEach(([x, y]) => c.set(x, y, 'k'))
    c.set(4, 5, 'w')
  },
  snail: (c) => {
    c.rect(2, 12, 12, 2, 'c').ellipse(13, 11, 1.8, 2.4, 'c')
    c.line(12, 9, 11, 6, 'C').line(14, 9, 15, 6, 'C')
    c.circle(7, 8.5, 4.6, 'l')
    c.recolor('l', 'L', (x, y) => {
      const a = Math.atan2(y - 8.5, x - 7)
      const r = Math.hypot(x - 7, y - 8.5)
      return Math.abs(((r - a * 0.7 + 20) % 2.6) - 1.3) < 0.45
    })
    c.set(13, 10, 'k')
  },
  acorn: (c) => {
    c.ellipse(8, 10.5, 4.2, 4.6, 'C')
    c.recolor('C', 'n', (x) => x > 9.5)
    c.ellipse(8, 6, 5.6, 2.6, 'N')
    c.rect(7, 1, 2, 3, 'N')
    c.set(6, 9, 'w')
  },
}

const cache = new Map<IconName, PixelArt>()

export function iconArt(name: IconName): PixelArt {
  let art = cache.get(name)
  if (!art) {
    const c = new PixelCanvas(SIZE, SIZE)
    DRAW[name](c)
    c.outline('o')
    art = c.toArt(PAL)
    cache.set(name, art)
  }
  return art
}

export const ICON_LABELS: Record<IconName, string> = {
  heart: 'heart', star: 'star', moon: 'moon', cloud: 'cloud', flower: 'flower',
  strawberry: 'strawberry', mushroom: 'mushroom', cherry: 'cherries', leaf: 'leaf',
  bunny: 'bunny', teacup: 'teacup', key: 'key', bell: 'bell', sock: 'sock', bow: 'bow',
  gift: 'gift', button: 'button', snail: 'snail', acorn: 'acorn',
}

/**
 * The colour family each icon is mostly made of, so the hidden-object game can
 * recolour it (a blue teacup versus a pink one). Null means it is not recoloured.
 */
export const ICON_FAMILY: Record<IconName, string | null> = {
  heart: 'r', star: 'y', moon: 'y', cloud: null, flower: 'p', strawberry: 'r',
  mushroom: 'r', cherry: 'r', leaf: 'g', bunny: null, teacup: 'b',
  key: 'y', bell: 'y', sock: 'b', bow: 'p', gift: 'l', button: 'm', snail: 'l', acorn: null,
}
