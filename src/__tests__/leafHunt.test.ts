import { describe, expect, it } from 'vitest'
import {
  ALL_DIRECTIONS,
  easyCount,
  MAX_EASY_WORDS,
  buildWordSearch,
  dailyLeafHunt,
  LEAF_HUNT_SIZE,
  LEAF_HUNT_WORDS,
  findOccurrences,
  hasUniqueAnswers,
  lineBetween,
  matchSelection,
  placeWords,
} from '../games/leafHunt/generator'
import { THEMES } from '../games/leafHunt/themes'
import { mulberry32 } from '../lib/rng'

const keyFor = (i: number) => {
  const d = new Date(2026, 0, 1 + i)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

describe('placeWords (backtracking)', () => {
  it('places every word inside the grid along a straight line', () => {
    const words = ['UMBRELLA', 'RAINCOAT', 'DRIZZLE', 'PUDDLE', 'SPLASH', 'WINDOW']
    const placed = placeWords(words, 8, mulberry32(42))
    expect(placed).not.toBeNull()
    for (const p of placed!) {
      expect(p.cells).toHaveLength(p.word.length)
      for (const [r, c] of p.cells) {
        expect(r).toBeGreaterThanOrEqual(0)
        expect(r).toBeLessThan(8)
        expect(c).toBeGreaterThanOrEqual(0)
        expect(c).toBeLessThan(8)
      }
    }
  })

  it('returns null when the words cannot possibly fit', () => {
    expect(placeWords(['ABCDEFGHI'], 8, mulberry32(1))).toBeNull()
  })
})

describe('buildWordSearch', () => {
  it('fills every cell and makes each word readable exactly once', () => {
    const words = ['TULIP', 'DAISY', 'POPPY', 'LILAC', 'ORCHID', 'PEONY']
    const ws = buildWordSearch(words, 8, mulberry32(7))
    expect(ws.grid.flat().every((ch) => /^[A-Z]$/.test(ch))).toBe(true)
    for (const w of words) expect(findOccurrences(ws.grid, w)).toHaveLength(1)
  })
})

const dirOf = (cells: readonly (readonly [number, number])[]) => [Math.sign(cells[1][0] - cells[0][0]), Math.sign(cells[1][1] - cells[0][1])]

describe('dailyLeafHunt (v2, harder)', () => {
  it('is deterministic for a date and break, and differs between breaks', () => {
    expect(dailyLeafHunt('2026-12-13', 2)).toEqual(dailyLeafHunt('2026-12-13', 2))
    expect(dailyLeafHunt('2026-12-13', 0).grid).not.toEqual(dailyLeafHunt('2026-12-13', 1).grid)
  })

  it('builds a valid 10x10, 8-word puzzle for every break of 120 days', () => {
    for (let i = 0; i < 120; i++) {
      for (const round of [0, 1, 2]) {
        const p = dailyLeafHunt(keyFor(i), round)
        expect(p.size).toBe(LEAF_HUNT_SIZE)
        expect(p.placements).toHaveLength(LEAF_HUNT_WORDS)
        for (const pl of p.placements) {
          expect(pl.cells.map(([r, c]) => p.grid[r][c]).join('')).toBe(pl.word)
        }
        expect(hasUniqueAnswers(p.grid, p.placements)).toBe(true)
      }
    }
  })

  it('is no longer "directly in a line": many words run backwards or diagonally', () => {
    let backwards = 0
    let diagonal = 0
    let total = 0
    for (let i = 0; i < 60; i++) {
      for (const pl of dailyLeafHunt(keyFor(i)).placements) {
        const [dr, dc] = dirOf(pl.cells)
        total++
        if (dc < 0 || (dc === 0 && dr < 0)) backwards++
        if (dr !== 0 && dc !== 0) diagonal++
      }
    }
    expect(backwards / total).toBeGreaterThan(0.3)
    expect(diagonal / total).toBeGreaterThan(0.4)
  })

  it('contains near-miss decoys (a word start that stops short)', () => {
    let withDecoy = 0
    for (let i = 0; i < 30; i++) {
      const p = dailyLeafHunt(keyFor(i))
      const found = p.words.some((w) => w.length >= 4 && findOccurrences(p.grid, w.slice(0, 3)).length > 1)
      if (found) withDecoy++
    }
    expect(withDecoy).toBeGreaterThan(25)
  })

  it('every theme word fits the grid and every theme has enough words', () => {
    for (const t of THEMES) {
      expect(t.words.length).toBeGreaterThanOrEqual(LEAF_HUNT_WORDS)
      for (const w of t.words) expect(w.length).toBeLessThanOrEqual(LEAF_HUNT_SIZE)
    }
  })

  it('never has more than two words reading the easy way (left-to-right or top-to-bottom)', () => {
    for (let i = 0; i < 90; i++) expect(easyCount(dailyLeafHunt(keyFor(i), i % 3))).toBeLessThanOrEqual(MAX_EASY_WORDS)
  })

  it('reads all eight directions', () => {
    expect(ALL_DIRECTIONS).toHaveLength(8)
  })
})

describe('selection helpers', () => {
  it('lineBetween only accepts straight lines', () => {
    expect(lineBetween([0, 0], [0, 3])).toHaveLength(4)
    expect(lineBetween([0, 0], [3, 3])).toHaveLength(4)
    expect(lineBetween([0, 0], [1, 3])).toBeNull()
  })

  it('matchSelection accepts a word selected backwards', () => {
    const placements = [{ word: 'CAT', cells: [[0, 0], [0, 1], [0, 2]] as [number, number][] }]
    expect(matchSelection([[0, 2], [0, 1], [0, 0]], placements)?.word).toBe('CAT')
    expect(matchSelection([[0, 0], [0, 1]], placements)).toBeNull()
  })
})
