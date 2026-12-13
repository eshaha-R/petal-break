import { rngFor, shuffle } from '../../lib/rng'
import { ICON_NAMES, type IconName } from '../../pixel/icons'

export interface Card {
  id: number
  icon: IconName
}

export const PAIRS = 8

/** Today's 4x4 layout: eight icons, each twice, in a seeded order. */
export function dailyDeck(dateKey: string, round = 0): Card[] {
  const rng = rngFor(dateKey, `twin-blooms#${round}`)
  const icons = shuffle(ICON_NAMES, rng).slice(0, PAIRS)
  return shuffle([...icons, ...icons], rng).map((icon, id) => ({ id, icon }))
}

export const PERFECT_MOVES = 12

export function rating(moves: number): string {
  if (moves <= 10) return 'Petal-perfect memory'
  if (moves <= 14) return 'Lovely focus'
  if (moves <= 20) return 'Nicely done'
  return 'All pairs found'
}
