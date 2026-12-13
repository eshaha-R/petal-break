import { ALL_GAMES, type GameId } from '../games/types'
import { allBreaks, doneGames, getDay } from './breaks'
import { addDays } from './date'
import type { SaveData } from './storage'

// ---- growth ------------------------------------------------------------------

/**
 * Plants grow one stage at a time with play. Growth is never taken away: a thirsty
 * plant droops and fades, but it keeps its size and perks up when you come back.
 */
export const STAGE_THRESHOLDS = [0, 1, 3, 6, 10, 15] as const
export const STAGE_NAMES = ['Seed', 'Sprout', 'Seedling', 'Budding', 'Blooming', 'Full bloom'] as const
export const MAX_STAGE = STAGE_THRESHOLDS.length - 1

/** Cherry trees grow with finished breaks. */
export const TREE_THRESHOLDS = [0, 1, 4, 9, 16, 25] as const

/** Growth points one fertiliser gives the plant it is used on. */
export const FERTILISER_BOOST = 2

export function stageFor(count: number, thresholds: readonly number[] = STAGE_THRESHOLDS): number {
  let stage = 0
  thresholds.forEach((t, i) => {
    if (count >= t) stage = i
  })
  return stage
}

/** Growth points until the next stage, or null at full bloom. */
export function toNextStage(count: number, thresholds: readonly number[] = STAGE_THRESHOLDS): number | null {
  const next = thresholds.find((t) => t > count)
  return next === undefined ? null : next - count
}

export interface GardenStats {
  /** Finished games per plant. */
  plays: Record<GameId, number>
  /** Plays plus fertiliser boosts: what the plant's size is based on. */
  growth: Record<GameId, number>
  /** Breaks with at least one finished game. */
  breaks: number
}

export function gardenStats(save: SaveData, until?: string): GardenStats {
  const plays = Object.fromEntries(ALL_GAMES.map((id) => [id, 0])) as Record<GameId, number>
  let breaks = 0
  for (const [key, day] of Object.entries(save.days)) {
    if (until && key > until) continue
    for (const b of day.breaks) {
      const done = doneGames(b)
      for (const id of done) plays[id]++
      if (done.length > 0) breaks++
    }
  }
  const growth = { ...plays }
  for (const use of save.fertiliserUsed) {
    if (until && use.date > until) continue
    if (use.game in growth) growth[use.game] += FERTILISER_BOOST
  }
  return { plays, growth, breaks }
}

export function stagesOf(stats: GardenStats): Record<GameId, number> {
  return Object.fromEntries(ALL_GAMES.map((id) => [id, stageFor(stats.growth[id])])) as Record<GameId, number>
}

// ---- thirst and withering ----------------------------------------------------

export const MAX_THIRST = 8
export const WILT_NAMES = ['Happy', 'Thirsty', 'Droopy', 'Very wilted'] as const

/**
 * Screen-time effect on thirst for one day. Kept separate so a future automatic
 * source (native app, OS automation) can feed the same rule as the manual check-in.
 */
export function screenTimeThirst(minutes: number | undefined): number {
  if (minutes === undefined) return 0
  if (minutes >= 240) return 2
  if (minutes >= 120) return 1
  if (minutes <= 30) return -1
  return 0
}

/**
 * Thirst is replayed day by day from the first break, so it is a pure function of
 * the save (nothing to drift out of sync between devices):
 *  - a past day with no break adds 1,
 *  - every break played that day takes away 2 (coming back heals quickly),
 *  - logged feed time adds up to 2, or takes 1 away on a light day.
 * It is capped, and plants never die: the worst state is "very wilted".
 */
export function thirstOn(save: SaveData, today: string): number {
  const first = Object.keys(save.days)
    .filter((k) => getDay(save, k).breaks.length > 0)
    .sort()[0]
  if (!first || first > today) return 0
  let thirst = 0
  for (let key = first; key <= today; key = addDays(key, 1)) {
    const day = getDay(save, key)
    const played = day.breaks.filter((b) => doneGames(b).length > 0).length
    if (played > 0) thirst = Math.max(0, thirst - 2 * played)
    else if (key < today) thirst += 1
    // applied after recovery, so a heavy feed day still shows even if you took a break
    thirst += screenTimeThirst(day.screenMinutes)
    thirst = Math.max(0, Math.min(MAX_THIRST, thirst))
  }
  return thirst
}

/** 0 happy, 1 thirsty, 2 droopy, 3 very wilted. */
export function wiltLevel(thirst: number): number {
  if (thirst <= 1) return 0
  if (thirst <= 3) return 1
  if (thirst <= 6) return 2
  return 3
}

// ---- fertiliser --------------------------------------------------------------

/** Breaks this far apart (start to start) count as "spread out" for the fertiliser bonus. */
export const SPREAD_MINUTES = 120
export const REST_MINUTES = 15

export function fertiliserBalance(save: SaveData): number {
  return Object.keys(save.fertiliserEarned).length - save.fertiliserUsed.length
}

/** True when all three of the day's breaks were played with real gaps between them. */
export function isSpreadDay(save: SaveData, key: string): boolean {
  const breaks = getDay(save, key).breaks.filter((b) => b.endedAt !== undefined && doneGames(b).length > 0)
  if (breaks.length < 3) return false
  const starts = breaks.map((b) => b.startedAt).sort((a, b) => a - b)
  return starts.every((t, i) => i === 0 || t - starts[i - 1] >= SPREAD_MINUTES * 60_000)
}

/** Fertiliser ids earned by the state of the given day that are not in the save yet. */
export function newAwards(save: SaveData, key: string): { id: string; reason: 'spread' | 'perfect' | 'rest' }[] {
  const out: { id: string; reason: 'spread' | 'perfect' | 'rest' }[] = []
  const day = getDay(save, key)
  const has = (id: string) => id in save.fertiliserEarned
  if (!has(`spread:${key}`) && isSpreadDay(save, key)) out.push({ id: `spread:${key}`, reason: 'spread' })
  const perfect = day.breaks.some((b) => Object.values(b.games).some((g) => g?.status === 'done' && g.summary?.perfect))
  if (!has(`perfect:${key}`) && perfect) out.push({ id: `perfect:${key}`, reason: 'perfect' })
  if (!has(`rest:${key}`) && day.restDone) out.push({ id: `rest:${key}`, reason: 'rest' })
  return out
}

export function applyAwards(save: SaveData, key: string, at: number): SaveData {
  const awards = newAwards(save, key)
  if (awards.length === 0) return save
  const earned = { ...save.fertiliserEarned }
  for (const a of awards) earned[a.id] = { at, reason: a.reason }
  return { ...save, fertiliserEarned: earned }
}

export function lastBreakAt(save: SaveData): number | undefined {
  return allBreaks(save).at(-1)?.startedAt
}
