import { describe, expect, it } from 'vitest'
import {
  buildWordSearch,
  dailyLeafHunt,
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

describe('dailyLeafHunt', () => {
  it('is deterministic for a date', () => {
    expect(dailyLeafHunt('2026-12-13')).toEqual(dailyLeafHunt('2026-12-13'))
  })

  it('builds a valid puzzle for a full year of dates', () => {
    for (let i = 0; i < 366; i++) {
      const p = dailyLeafHunt(keyFor(i))
      expect(p.words).toHaveLength(6)
      expect(p.placements).toHaveLength(6)
      for (const pl of p.placements) {
        expect(pl.cells.map(([r, c]) => p.grid[r][c]).join('')).toBe(pl.word)
      }
      expect(hasUniqueAnswers(p.grid, p.placements)).toBe(true)
    }
  })

  it('every theme word fits the 8x8 grid', () => {
    for (const t of THEMES) for (const w of t.words) expect(w.length).toBeLessThanOrEqual(8)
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
