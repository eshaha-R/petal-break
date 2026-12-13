import { describe, expect, it } from 'vitest'
import { dailyDeck, PAIRS } from '../games/twinBlooms/deck'
import { ALL_GAMES } from '../games/types'
import { dayNumber, weekKeys } from '../lib/date'
import { gardenStats, stageFor, toNextStage } from '../lib/growth'
import { hashString, mulberry32, shuffle } from '../lib/rng'
import { dailyOrder, doneCount, nextGame } from '../lib/session'
import { emptySave, loadSave } from '../lib/storage'

describe('rng', () => {
  it('is deterministic and in [0, 1)', () => {
    const a = mulberry32(hashString('x'))
    const b = mulberry32(hashString('x'))
    for (let i = 0; i < 100; i++) {
      const v = a()
      expect(v).toBe(b())
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('shuffle keeps every element', () => {
    const items = Array.from({ length: 20 }, (_, i) => i)
    expect(shuffle(items, mulberry32(3)).sort((x, y) => x - y)).toEqual(items)
  })
})

describe('dates', () => {
  it('counts days from 2026-01-01', () => {
    expect(dayNumber('2026-01-01')).toBe(0)
    expect(dayNumber('2026-12-13')).toBe(346)
  })

  it('builds a Monday-to-Sunday week', () => {
    const w = weekKeys('2026-12-13') // a Sunday
    expect(w[0]).toBe('2026-12-07')
    expect(w[6]).toBe('2026-12-13')
  })
})

describe('session', () => {
  it('orders all three games deterministically', () => {
    const order = dailyOrder('2026-12-13')
    expect(order).toEqual(dailyOrder('2026-12-13'))
    expect([...order].sort()).toEqual([...ALL_GAMES].sort())
  })

  it('finds the next unfinished game', () => {
    const day = { order: dailyOrder('2026-12-13'), games: { [dailyOrder('2026-12-13')[0]]: { status: 'done' as const } } }
    expect(doneCount(day)).toBe(1)
    expect(nextGame(day)).toBe(day.order[1])
  })
})

describe('growth', () => {
  it('maps play counts to stages', () => {
    expect(stageFor(0)).toBe(0)
    expect(stageFor(1)).toBe(1)
    expect(stageFor(3)).toBe(2)
    expect(stageFor(9)).toBe(5)
    expect(stageFor(100)).toBe(5)
    expect(toNextStage(2)).toBe(2)
    expect(toNextStage(9)).toBeNull()
  })

  it('counts plays and finished sessions', () => {
    const save = emptySave()
    save.days['2026-12-12'] = { order: [...ALL_GAMES], games: { fivePetals: { status: 'done' } }, sessionDone: false }
    save.days['2026-12-13'] = {
      order: [...ALL_GAMES],
      games: { fivePetals: { status: 'done' }, leafHunt: { status: 'done' }, twinBlooms: { status: 'done' } },
      sessionDone: true,
    }
    const s = gardenStats(save)
    expect(s.plays.fivePetals).toBe(2)
    expect(s.plays.twinBlooms).toBe(1)
    expect(s.sessions).toBe(1)
    expect(gardenStats(save, '2026-12-12').plays.fivePetals).toBe(1)
  })
})

describe('twin blooms deck', () => {
  it('has eight pairs', () => {
    const deck = dailyDeck('2026-12-13')
    expect(deck).toHaveLength(PAIRS * 2)
    const counts = new Map<string, number>()
    for (const c of deck) counts.set(c.icon, (counts.get(c.icon) ?? 0) + 1)
    expect([...counts.values()].every((n) => n === 2)).toBe(true)
  })
})

describe('storage', () => {
  it('survives corrupt or missing data', () => {
    expect(loadSave({ getItem: () => '{not json' })).toEqual(emptySave())
    expect(loadSave({ getItem: () => null })).toEqual(emptySave())
    expect(loadSave({ getItem: () => JSON.stringify({ version: 99 }) })).toEqual(emptySave())
  })
})
