import { ALL_GAMES, type GameId } from '../games/types'
import type { SaveData } from './storage'

/**
 * Plants grow one stage at a time as you play. They never wilt: missing a day costs
 * nothing, which is a deliberate choice against guilt-driven streak mechanics.
 */
export const STAGE_THRESHOLDS = [0, 1, 2, 4, 6, 9] as const
export const STAGE_NAMES = ['Seed', 'Sprout', 'Seedling', 'Budding', 'Blooming', 'Full bloom'] as const
export const MAX_STAGE = STAGE_THRESHOLDS.length - 1

/** Cherry tree grows with completed daily breaks. */
export const TREE_THRESHOLDS = [0, 1, 3, 6, 10, 15] as const

export function stageFor(count: number, thresholds: readonly number[] = STAGE_THRESHOLDS): number {
  let stage = 0
  thresholds.forEach((t, i) => {
    if (count >= t) stage = i
  })
  return stage
}

/** How many more plays until the next stage, or null at full bloom. */
export function toNextStage(count: number, thresholds: readonly number[] = STAGE_THRESHOLDS): number | null {
  const next = thresholds.find((t) => t > count)
  return next === undefined ? null : next - count
}

export interface GardenStats {
  plays: Record<GameId, number>
  sessions: number
}

export function gardenStats(save: SaveData, until?: string): GardenStats {
  const plays = Object.fromEntries(ALL_GAMES.map((id) => [id, 0])) as Record<GameId, number>
  let sessions = 0
  for (const [key, day] of Object.entries(save.days)) {
    if (until && key > until) continue
    for (const id of ALL_GAMES) if (day.games[id]?.status === 'done') plays[id]++
    if (day.sessionDone) sessions++
  }
  return { plays, sessions }
}
