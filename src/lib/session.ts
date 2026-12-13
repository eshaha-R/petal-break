import { ALL_GAMES, type GameId } from '../games/types'
import { rngFor, shuffle } from './rng'
import type { DayRecord, SaveData } from './storage'

/** Number of games in one daily break. */
export const SESSION_SIZE = 3

/** Today's games, in a seeded order. With more games added later this picks 3 of N. */
export function dailyOrder(dateKey: string, pool: readonly GameId[] = ALL_GAMES): GameId[] {
  return shuffle(pool, rngFor(dateKey, 'session-order')).slice(0, SESSION_SIZE)
}

export function getDay(save: SaveData, dateKey: string): DayRecord {
  return save.days[dateKey] ?? { order: dailyOrder(dateKey), games: {} }
}

export function nextGame(day: DayRecord): GameId | undefined {
  return day.order.find((id) => day.games[id]?.status !== 'done')
}

export function doneCount(day: DayRecord): number {
  return day.order.filter((id) => day.games[id]?.status === 'done').length
}
