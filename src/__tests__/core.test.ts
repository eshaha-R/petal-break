import { describe, expect, it } from 'vitest'
import { dailyDeck, PAIRS } from '../games/twinBlooms/deck'
import type { GameId } from '../games/types'
import {
  BREAKS_PER_DAY,
  breakStatus,
  changeGap,
  closeStaleBreaks,
  gapFor,
  GAMES_PER_BREAK,
  pickable,
  startBreak,
  trustedNow,
  trustedToday,
} from '../lib/breaks'
import { addDays, dayNumber, weekKeys } from '../lib/date'
import {
  applyAwards,
  fertiliserBalance,
  gardenStats,
  isSpreadDay,
  MAX_THIRST,
  screenTimeThirst,
  stageFor,
  thirstOn,
  toNextStage,
  wiltLevel,
} from '../lib/growth'
import { hashString, mulberry32, shuffle } from '../lib/rng'
import { emptySave, loadSave, migrateV1, type BreakRecord, type SaveData } from '../lib/storage'
import { exportCode, importCode, mergeSaves } from '../lib/sync'

const at = (key: string, hour: number) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, hour).getTime()
}

let seq = 0
function brk(key: string, hour: number, games: GameId[] = ['fivePetals'], index = 0, ended = true): BreakRecord {
  return {
    id: `b${++seq}`,
    index,
    startedAt: at(key, hour),
    ...(ended ? { endedAt: at(key, hour) + 5 * 60_000 } : {}),
    picks: games,
    games: Object.fromEntries(games.map((g) => [g, { status: 'done' as const, summary: { won: true, headline: '' } }])),
  }
}

function saveWith(days: Record<string, BreakRecord[]>, extra: Partial<SaveData> = {}): SaveData {
  const s = emptySave()
  for (const [k, breaks] of Object.entries(days)) s.days[k] = { breaks }
  return { ...s, ...extra }
}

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
  it('counts days from 2026-01-01 and adds days across months', () => {
    expect(dayNumber('2026-01-01')).toBe(0)
    expect(dayNumber('2026-12-13')).toBe(346)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('builds a Monday-to-Sunday week', () => {
    const w = weekKeys('2026-12-13') // a Sunday
    expect(w[0]).toBe('2026-12-07')
    expect(w[6]).toBe('2026-12-13')
  })
})

describe('breaks: three a day, any time, spaced out', () => {
  const day = '2026-12-13'

  it('opens the first break straight away and allows only one open break', () => {
    let s = emptySave()
    expect(breakStatus(s, day, at(day, 9)).kind).toBe('ready')
    s = startBreak(s, day, at(day, 9))
    expect(breakStatus(s, day, at(day, 9)).kind).toBe('active')
    expect(startBreak(s, day, at(day, 9))).toBe(s)
  })

  it('makes you wait the gap after a break, then opens the next', () => {
    const s = saveWith({ [day]: [brk(day, 9)] })
    const status = breakStatus(s, day, at(day, 9) + 30 * 60_000)
    expect(status.kind).toBe('waiting')
    expect(breakStatus(s, day, at(day, 11)).kind).toBe('ready')
  })

  it('rests after three breaks until tomorrow', () => {
    const s = saveWith({ [day]: [brk(day, 9, undefined, 0), brk(day, 12, undefined, 1), brk(day, 15, undefined, 2)] })
    expect(breakStatus(s, day, at(day, 20)).kind).toBe('resting')
    expect(breakStatus(s, addDays(day, 1), at(addDays(day, 1), 9)).kind).toBe('ready')
    expect(BREAKS_PER_DAY).toBe(3)
  })

  it('lets you pick games freely, two per break, never the same twice', () => {
    const b = { ...brk(day, 9, []), endedAt: undefined }
    expect(pickable(b)).toHaveLength(4)
    const one = { ...b, picks: ['leafHunt' as GameId] }
    expect(pickable(one)).not.toContain('leafHunt')
    expect(pickable({ ...b, picks: ['leafHunt', 'twinBlooms'] as GameId[] })).toEqual([])
    expect(GAMES_PER_BREAK).toBe(2)
  })

  it('lowering the gap only applies tomorrow; raising applies now', () => {
    const base = emptySave().settings
    const lowered = changeGap(base, 0, day, addDays(day, 1))
    expect(gapFor(lowered, day)).toBe(60)
    expect(gapFor(lowered, addDays(day, 1))).toBe(0)
    expect(gapFor(changeGap(base, 120, day, addDays(day, 1)), day)).toBe(120)
  })

  it('closes a break left open on an earlier day so it still counts', () => {
    const s = saveWith({ '2026-12-12': [brk('2026-12-12', 22, ['fivePetals'], 0, false)] })
    const closed = closeStaleBreaks(s, day)
    expect(closed.days['2026-12-12'].breaks[0].endedAt).toBeDefined()
  })
})

describe('clock guard', () => {
  it('never moves backwards when the device clock is wound back', () => {
    const s = { ...emptySave(), lastSeenAt: at('2026-12-13', 15) }
    expect(trustedNow(s, at('2026-12-12', 10))).toBe(at('2026-12-13', 15))
    expect(trustedToday(s, at('2026-12-01', 10))).toBe('2026-12-13')
  })
})

describe('growth and fertiliser', () => {
  it('maps growth to stages', () => {
    expect(stageFor(0)).toBe(0)
    expect(stageFor(1)).toBe(1)
    expect(stageFor(3)).toBe(2)
    expect(stageFor(15)).toBe(5)
    expect(toNextStage(4)).toBe(2)
    expect(toNextStage(15)).toBeNull()
  })

  it('counts plays and adds fertiliser boosts to growth', () => {
    const s = saveWith({ '2026-12-12': [brk('2026-12-12', 9, ['fivePetals', 'peekABloom'])] })
    s.fertiliserUsed = [{ id: 'u1', at: 0, date: '2026-12-12', game: 'peekABloom' }]
    const st = gardenStats(s)
    expect(st.plays.fivePetals).toBe(1)
    expect(st.growth.peekABloom).toBe(3)
    expect(st.breaks).toBe(1)
  })

  it('awards one fertiliser for a perfect game per day, never twice', () => {
    const day = '2026-12-13'
    const b = brk(day, 9)
    b.games.fivePetals = { status: 'done', summary: { won: true, headline: '', perfect: true } }
    let s = saveWith({ [day]: [b] })
    s = applyAwards(s, day, 1)
    s = applyAwards(s, day, 2)
    expect(fertiliserBalance(s)).toBe(1)
  })

  it('awards the spread bonus only for three breaks at least two hours apart', () => {
    const day = '2026-12-13'
    const spread = saveWith({ [day]: [brk(day, 9, undefined, 0), brk(day, 12, undefined, 1), brk(day, 17, undefined, 2)] })
    const bunched = saveWith({ [day]: [brk(day, 9, undefined, 0), brk(day, 10, undefined, 1), brk(day, 17, undefined, 2)] })
    expect(isSpreadDay(spread, day)).toBe(true)
    expect(isSpreadDay(bunched, day)).toBe(false)
  })
})

describe('gentle withering', () => {
  it('stays happy for one missed day, droops after a few, never passes the cap', () => {
    const s = saveWith({ '2026-12-01': [brk('2026-12-01', 9)] })
    expect(wiltLevel(thirstOn(s, '2026-12-02'))).toBe(0) // today, nothing played yet
    expect(wiltLevel(thirstOn(s, '2026-12-03'))).toBe(0) // one missed day
    expect(wiltLevel(thirstOn(s, '2026-12-04'))).toBe(1) // two missed days: thirsty
    expect(wiltLevel(thirstOn(s, '2026-12-08'))).toBe(2)
    expect(wiltLevel(thirstOn(s, '2026-12-09'))).toBe(3)
    expect(thirstOn(s, '2026-12-31')).toBe(MAX_THIRST)
  })

  it('recovers quickly when you come back', () => {
    const s = saveWith({ '2026-12-01': [brk('2026-12-01', 9)], '2026-12-08': [brk('2026-12-08', 9), brk('2026-12-08', 13, undefined, 1)] })
    expect(thirstOn(s, '2026-12-07')).toBe(5)
    expect(thirstOn(s, '2026-12-08')).toBe(2)
  })

  it('heavy feed days make the garden thirstier, light days help', () => {
    expect(screenTimeThirst(undefined)).toBe(0)
    expect(screenTimeThirst(15)).toBe(-1)
    expect(screenTimeThirst(150)).toBe(1)
    expect(screenTimeThirst(270)).toBe(2)
    const s = saveWith({ '2026-12-01': [brk('2026-12-01', 9)], '2026-12-02': [brk('2026-12-02', 9)] })
    s.days['2026-12-02'].screenMinutes = 270
    expect(thirstOn(s, '2026-12-02')).toBe(2)
  })
})

describe('sync merge', () => {
  const day = '2026-12-13'

  it('is commutative and idempotent', () => {
    const a = saveWith({ [day]: [brk(day, 9)] }, { updatedAt: 1 })
    const b = saveWith({ [day]: [brk(day, 12)], '2026-12-12': [brk('2026-12-12', 9)] }, { updatedAt: 2 })
    const ab = mergeSaves(a, b)
    expect(ab).toEqual(mergeSaves(b, a))
    expect(mergeSaves(ab, ab)).toEqual(ab)
    expect(ab.days[day].breaks).toHaveLength(2)
  })

  it('keeps only the earliest three breaks of a day across devices', () => {
    const phone = saveWith({ [day]: [brk(day, 8), brk(day, 10), brk(day, 12)] })
    const pc = saveWith({ [day]: [brk(day, 9), brk(day, 11)] })
    const merged = mergeSaves(phone, pc)
    expect(merged.days[day].breaks.map((b) => new Date(b.startedAt).getHours())).toEqual([8, 9, 10])
  })

  it('a finished game wins over the same game in progress', () => {
    const done = brk(day, 9, ['twinBlooms'])
    const playing: BreakRecord = { ...done, games: { twinBlooms: { status: 'playing', state: { moves: 3 } } } }
    const merged = mergeSaves(saveWith({ [day]: [playing] }), saveWith({ [day]: [done] }))
    expect(merged.days[day].breaks[0].games.twinBlooms?.status).toBe('done')
  })

  it('unions fertiliser earned and used', () => {
    const a = saveWith({}, { fertiliserEarned: { 'rest:x': { at: 1, reason: 'rest' } } })
    const b = saveWith({}, { fertiliserEarned: { 'perfect:x': { at: 2, reason: 'perfect' } }, fertiliserUsed: [{ id: 'u', at: 3, date: day, game: 'leafHunt' }] })
    expect(fertiliserBalance(mergeSaves(a, b))).toBe(1)
  })

  it('round-trips through a transfer code and rejects junk', () => {
    const s = saveWith({ [day]: [brk(day, 9)] }, { lastSeenAt: 5, updatedAt: 5 })
    expect(importCode(exportCode(s))).toEqual(s)
    expect(() => importCode('hello')).toThrow()
    expect(() => importCode('PETAL2:@@@')).toThrow()
  })
})

describe('storage', () => {
  it('survives corrupt or missing data', () => {
    expect(loadSave({ getItem: () => '{not json' })).toEqual(emptySave())
    expect(loadSave({ getItem: () => null })).toEqual(emptySave())
    expect(loadSave({ getItem: () => JSON.stringify({ version: 99 }) })).toEqual(emptySave())
  })

  it('migrates a phase 1 save into breaks', () => {
    const v1 = {
      version: 1,
      days: {
        '2026-12-12': {
          order: ['fivePetals', 'leafHunt', 'twinBlooms'],
          games: { fivePetals: { status: 'done' }, leafHunt: { status: 'done' }, twinBlooms: { status: 'done' } },
          sessionDone: true,
        },
      },
    }
    const s = migrateV1(v1 as never)
    expect(s.days['2026-12-12'].breaks).toHaveLength(1)
    expect(gardenStats(s).plays.leafHunt).toBe(1)
    const fromStore = loadSave({ getItem: (k: string) => (k === 'petal-break:v1' ? JSON.stringify(v1) : null) })
    expect(fromStore.days['2026-12-12'].breaks[0].picks).toHaveLength(3)
  })
})

describe('twin blooms deck', () => {
  it('has eight pairs and differs per break', () => {
    const deck = dailyDeck('2026-12-13')
    expect(deck).toHaveLength(PAIRS * 2)
    const counts = new Map<string, number>()
    for (const c of deck) counts.set(c.icon, (counts.get(c.icon) ?? 0) + 1)
    expect([...counts.values()].every((n) => n === 2)).toBe(true)
    expect(dailyDeck('2026-12-13', 1)).not.toEqual(deck)
  })
})
