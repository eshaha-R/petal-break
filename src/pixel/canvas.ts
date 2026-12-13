/**
 * A tiny pixel-art toolkit. Sprites are drawn in code on a character grid
 * (one char = one palette colour, '.' = transparent) and rendered as crisp SVG.
 * Nothing here is a copied asset: every sprite in the app is generated this way.
 */
export type Palette = Record<string, string>

export interface PixelArt {
  w: number
  h: number
  rows: string[]
  palette: Palette
}

export class PixelCanvas {
  readonly w: number
  readonly h: number
  private px: string[][]

  constructor(w: number, h: number) {
    this.w = w
    this.h = h
    this.px = Array.from({ length: h }, () => Array(w).fill('.'))
  }

  get(x: number, y: number): string {
    return this.px[y]?.[x] ?? '.'
  }

  set(x: number, y: number, c: string): this {
    const xi = Math.round(x)
    const yi = Math.round(y)
    if (xi >= 0 && xi < this.w && yi >= 0 && yi < this.h) this.px[yi][xi] = c
    return this
  }

  /** Fill every pixel whose centre satisfies the predicate. */
  fill(c: string, inside: (x: number, y: number) => boolean): this {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) if (inside(x + 0.5, y + 0.5)) this.px[y][x] = c
    return this
  }

  circle(cx: number, cy: number, r: number, c: string): this {
    return this.fill(c, (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r)
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: string): this {
    return this.fill(c, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1)
  }

  rect(x: number, y: number, w: number, h: number, c: string): this {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c)
    return this
  }

  /** Bresenham line. */
  line(x0: number, y0: number, x1: number, y1: number, c: string): this {
    let [x, y] = [Math.round(x0), Math.round(y0)]
    const [tx, ty] = [Math.round(x1), Math.round(y1)]
    const dx = Math.abs(tx - x)
    const dy = -Math.abs(ty - y)
    const sx = x < tx ? 1 : -1
    const sy = y < ty ? 1 : -1
    let err = dx + dy
    for (;;) {
      this.set(x, y, c)
      if (x === tx && y === ty) break
      const e2 = 2 * err
      if (e2 >= dy) {
        err += dy
        x += sx
      }
      if (e2 <= dx) {
        err += dx
        y += sy
      }
    }
    return this
  }

  /** Replace only pixels of colour `from` that satisfy the predicate (for shading). */
  recolor(from: string, to: string, where: (x: number, y: number) => boolean): this {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) if (this.px[y][x] === from && where(x + 0.5, y + 0.5)) this.px[y][x] = to
    return this
  }

  /**
   * Draw a 1px outline around every opaque shape (4-neighbour). Colours listed in
   * `skip` never cast an outline, which keeps thin stems from turning into dark bars.
   */
  outline(c = 'o', skip = ''): this {
    const next = this.px.map((row) => row.slice())
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.px[y][x] !== '.') continue
        const touches = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => {
          const v = this.get(x + dx, y + dy)
          return v !== '.' && v !== c && !skip.includes(v)
        })
        if (touches) next[y][x] = c
      }
    this.px = next
    return this
  }

  stamp(rows: string[], ox: number, oy: number): this {
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && this.set(ox + x, oy + y, ch)))
    return this
  }

  toArt(palette: Palette): PixelArt {
    return { w: this.w, h: this.h, rows: this.px.map((r) => r.join('')), palette }
  }
}

export interface Run {
  x: number
  y: number
  len: number
  color: string
}

/** Merge horizontal runs of the same colour so SVGs stay small. */
export function toRuns(art: PixelArt): Run[] {
  const runs: Run[] = []
  art.rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let len = 1
      while (row[x + len] === ch) len++
      if (ch !== '.' && art.palette[ch]) runs.push({ x, y, len, color: art.palette[ch] })
      x += len
    }
  })
  return runs
}
