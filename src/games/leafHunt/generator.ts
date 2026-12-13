import { dayNumber } from '../../lib/date'
import { mulberry32, pickN, randInt, rngFor, shuffle, type Rng } from '../../lib/rng'
import { THEMES, type Theme } from './themes'

export type Cell = readonly [row: number, col: number]
export type Direction = readonly [dRow: number, dCol: number]

export interface Placement {
  word: string
  cells: Cell[]
}

export interface WordSearch {
  size: number
  grid: string[][]
  placements: Placement[]
}

/** Gentle directions only (no backwards words): across, down, and both diagonals reading left to right. */
export const FRIENDLY_DIRECTIONS: Direction[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [-1, 1],
]

export const ALL_DIRECTIONS: Direction[] = [
  [0, 1], [1, 0], [1, 1], [-1, 1],
  [0, -1], [-1, 0], [-1, -1], [1, -1],
]

// Filler letters weighted roughly by English frequency, so the grid looks like text
// rather than noise, without making accidental real words too common.
const FILLER = 'EEEEAAAIIIOOONNRRSSTTLLDDUCMPGHBYFKWV'

interface Candidate {
  row: number
  col: number
  dir: Direction
}

function cellsFor(word: string, { row, col, dir }: Candidate): Cell[] {
  return Array.from(word, (_, i) => [row + dir[0] * i, col + dir[1] * i] as const)
}

function fits(grid: (string | null)[][], word: string, c: Candidate): boolean {
  const size = grid.length
  let fresh = 0
  const ok = cellsFor(word, c).every(([r, col], i) => {
    if (r < 0 || r >= size || col < 0 || col >= size) return false
    const existing = grid[r][col]
    if (existing === null) fresh++
    return existing === null || existing === word[i]
  })
  // Crossing other words is fine, but a word may not hide entirely inside another
  // (RAIN inside RAINBOW), or the player could never tell the two apart.
  return ok && fresh > 0
}

/**
 * Places words with depth-first backtracking. Longest words go first because they
 * have the fewest legal positions; each level tries its candidates in a seeded random
 * order and undoes its writes when a later word cannot be placed.
 */
export function placeWords(
  words: string[],
  size: number,
  rng: Rng,
  directions: Direction[] = FRIENDLY_DIRECTIONS,
  maxSteps = 20_000,
): Placement[] | null {
  const order = [...words].sort((a, b) => b.length - a.length)
  const grid: (string | null)[][] = Array.from({ length: size }, () => Array(size).fill(null))
  const placed: Placement[] = []
  let steps = 0

  const solve = (index: number): boolean => {
    if (index === order.length) return true
    const word = order[index]
    const candidates: Candidate[] = []
    for (let row = 0; row < size; row++)
      for (let col = 0; col < size; col++)
        for (const dir of directions) candidates.push({ row, col, dir })

    for (const c of shuffle(candidates, rng)) {
      if (++steps > maxSteps) return false
      if (!fits(grid, word, c)) continue
      const cells = cellsFor(word, c)
      const written: Cell[] = []
      cells.forEach(([r, col], i) => {
        if (grid[r][col] === null) {
          grid[r][col] = word[i]
          written.push([r, col])
        }
      })
      placed.push({ word, cells })
      if (solve(index + 1)) return true
      placed.pop()
      written.forEach(([r, col]) => (grid[r][col] = null))
    }
    return false
  }

  return solve(0) ? placed : null
}

/** Every start/end cell pair where `word` can be read in the grid, in any of 8 directions. */
export function findOccurrences(grid: string[][], word: string): Cell[][] {
  const size = grid.length
  const hits: Cell[][] = []
  for (let row = 0; row < size; row++)
    for (let col = 0; col < size; col++)
      for (const dir of ALL_DIRECTIONS) {
        const cells = cellsFor(word, { row, col, dir })
        const ok = cells.every(
          ([r, c], i) => r >= 0 && r < size && c >= 0 && c < size && grid[r][c] === word[i],
        )
        if (ok) hits.push(cells)
      }
  return hits
}

export interface BuildOptions {
  directions?: Direction[]
  /** Near-miss fragments to scatter (a word minus its last letter, possibly reversed). */
  decoys?: number
}

/**
 * Writes "near misses" into empty cells: the start of a target word that stops one
 * letter short. They make a quick scan for the first letters much less reliable.
 */
export function addDecoys(
  grid: (string | null)[][],
  words: string[],
  count: number,
  rng: Rng,
  directions: Direction[],
): number {
  const size = grid.length
  let placed = 0
  for (let tries = 0; placed < count && tries < count * 60; tries++) {
    const word = words[randInt(rng, words.length)]
    if (word.length < 4) continue
    const frag = word.slice(0, word.length - 1 - randInt(rng, 2))
    const c: Candidate = { row: randInt(rng, size), col: randInt(rng, size), dir: directions[randInt(rng, directions.length)] }
    const cells = cellsFor(frag, c)
    const free = cells.every(([r, col]) => r >= 0 && r < size && col >= 0 && col < size && grid[r][col] === null)
    if (!free) continue
    cells.forEach(([r, col], i) => (grid[r][col] = frag[i]))
    placed++
  }
  return placed
}

export function buildWordSearch(words: string[], size: number, rng: Rng, attempts = 30, options: BuildOptions = {}): WordSearch {
  const directions = options.directions ?? FRIENDLY_DIRECTIONS
  for (let attempt = 0; attempt < attempts; attempt++) {
    const placements = placeWords(words, size, rng, directions)
    if (!placements) continue
    const draft: (string | null)[][] = Array.from({ length: size }, () => Array(size).fill(null))
    for (const p of placements) p.cells.forEach(([r, c], i) => (draft[r][c] = p.word[i]))
    if (options.decoys) addDecoys(draft, words, options.decoys, rng, directions)
    const grid: string[][] = draft.map((row) => row.map((ch) => ch ?? ''))
    for (let r = 0; r < size; r++)
      for (let c = 0; c < size; c++) if (!grid[r][c]) grid[r][c] = FILLER[randInt(rng, FILLER.length)]

    if (hasUniqueAnswers(grid, placements)) return { size, grid, placements }
  }
  throw new Error(`Could not build a ${size}x${size} word search for: ${words.join(', ')}`)
}

/**
 * Reject grids where filler accidentally spells a target word somewhere else, so every
 * word has exactly one answer. A hit that lies wholly inside a placed word (RAIN within
 * RAINBOW, or a palindrome read backwards) is not a second answer.
 */
export function hasUniqueAnswers(grid: string[][], placements: Placement[]): boolean {
  const cellSets = placements.map((p) => new Set(p.cells.map(([r, c]) => `${r},${c}`)))
  return placements.every((p) =>
    findOccurrences(grid, p.word).every((hit) =>
      cellSets.some((set) => hit.every(([r, c]) => set.has(`${r},${c}`))),
    ),
  )
}

export interface DailyLeafHunt extends WordSearch {
  theme: Theme
  words: string[]
}

const THEME_CYCLE = shuffle(THEMES, mulberry32(0x1eaf_0001))

export const LEAF_HUNT_SIZE = 10
export const LEAF_HUNT_WORDS = 8
export const LEAF_HUNT_DECOYS = 6

/** Placement directions, weighted so roughly half the words are diagonal and half run backwards. */
const HARD_DIRECTIONS: Direction[] = [...ALL_DIRECTIONS, [1, 1], [-1, -1], [-1, 1], [1, -1]]

/** The puzzle for one break: date and break index pick the theme, words and layout. */
export function dailyLeafHunt(dateKey: string, round = 0): DailyLeafHunt {
  const n = dayNumber(dateKey) * 3 + round
  const theme = THEME_CYCLE[((n % THEME_CYCLE.length) + THEME_CYCLE.length) % THEME_CYCLE.length]
  const rng = rngFor(dateKey, `leaf-hunt#${round}`)
  const words = pickN(theme.words, LEAF_HUNT_WORDS, rng).sort((a, b) => a.length - b.length || a.localeCompare(b))
  let best: WordSearch | null = null
  for (let tries = 0; tries < 12; tries++) {
    const ws = buildWordSearch(words, LEAF_HUNT_SIZE, rng, 40, { directions: HARD_DIRECTIONS, decoys: LEAF_HUNT_DECOYS })
    if (!best || easyCount(ws) < easyCount(best)) best = ws
    if (easyCount(ws) <= MAX_EASY_WORDS) break
  }
  return { theme, words, ...(best as WordSearch) }
}

/** At most this many words may read the "easy" way (left to right, or top to bottom). */
export const MAX_EASY_WORDS = 2

export function easyCount(ws: WordSearch): number {
  return ws.placements.filter((p) => {
    const [a, b] = [p.cells[0], p.cells[1]]
    const dr = b[0] - a[0]
    const dc = b[1] - a[1]
    return (dr === 0 && dc === 1) || (dr === 1 && dc === 0)
  }).length
}

/** Cells on the straight line from a to b, or null if a and b are not in line. */
export function lineBetween(a: Cell, b: Cell): Cell[] | null {
  const dr = b[0] - a[0]
  const dc = b[1] - a[1]
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null
  const len = Math.max(Math.abs(dr), Math.abs(dc))
  const step: Direction = [Math.sign(dr), Math.sign(dc)]
  return Array.from({ length: len + 1 }, (_, i) => [a[0] + step[0] * i, a[1] + step[1] * i] as const)
}

/** Which word (if any) a selected line spells, forwards or backwards. */
export function matchSelection(selection: Cell[], placements: Placement[]): Placement | null {
  const key = (cells: Cell[]) => cells.map(([r, c]) => `${r},${c}`).join('|')
  const sel = key(selection)
  const rev = key([...selection].reverse())
  return placements.find((p) => key(p.cells) === sel || key(p.cells) === rev) ?? null
}
