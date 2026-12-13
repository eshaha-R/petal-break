import { ALL_GAMES, type GameId } from '../games/types'
import { toDateKey } from './date'
import { newId, type BreakRecord, type DayRecord, type SaveData, type Settings } from './storage'

/** Breaks you can take in one day. */
export const BREAKS_PER_DAY = 3
/** Games you can pick inside one break (about five minutes). */
export const GAMES_PER_BREAK = 2

export const GAP_OPTIONS = [0, 30, 60, 90, 120] as const

const MIN = 60_000

// ---- clock -------------------------------------------------------------------

/**
 * The time the app trusts. Winding the device clock back cannot move it backwards,
 * so it cannot be used to replay a day or skip a gap. (Winding it forward only
 * spends tomorrow's breaks early, and makes the garden thirsty for the skipped days.)
 */
export function trustedNow(save: SaveData, now: number = Date.now()): number {
  return Math.max(now, save.lastSeenAt)
}

export function trustedToday(save: SaveData, now: number = Date.now()): string {
  return toDateKey(new Date(trustedNow(save, now)))
}

// ---- settings ----------------------------------------------------------------

/** The gap in force on `today`, including a lowered gap once its start date arrives. */
export function gapFor(settings: Settings, today: string): number {
  const p = settings.pendingGap
  return p && today >= p.from ? p.minutes : settings.minGapMinutes
}

/** Changing the gap: raising applies now, lowering applies from tomorrow. */
export function changeGap(settings: Settings, minutes: number, today: string, tomorrow: string): Settings {
  const current = gapFor(settings, today)
  if (minutes >= current) return { minGapMinutes: minutes }
  return { minGapMinutes: current, pendingGap: { minutes, from: tomorrow } }
}

// ---- days and breaks ---------------------------------------------------------

export function getDay(save: SaveData, key: string): DayRecord {
  return save.days[key] ?? { breaks: [] }
}

export function allBreaks(save: SaveData): BreakRecord[] {
  return Object.values(save.days)
    .flatMap((d) => d.breaks)
    .sort((a, b) => a.startedAt - b.startedAt)
}

export function isFinished(b: BreakRecord): boolean {
  return b.endedAt !== undefined
}

export type BreakStatus =
  | { kind: 'active'; brk: BreakRecord }
  | { kind: 'ready'; index: number }
  | { kind: 'waiting'; index: number; until: number }
  | { kind: 'resting' }

/** What the garden screen should offer right now. */
export function breakStatus(save: SaveData, today: string, now: number): BreakStatus {
  const day = getDay(save, today)
  const open = day.breaks.find((b) => !isFinished(b))
  if (open) return { kind: 'active', brk: open }
  if (day.breaks.length >= BREAKS_PER_DAY) return { kind: 'resting' }
  const last = allBreaks(save).at(-1)
  const gap = gapFor(save.settings, today) * MIN
  if (last && gap > 0) {
    const until = (last.endedAt ?? last.startedAt) + gap
    if (now < until) return { kind: 'waiting', index: day.breaks.length, until }
  }
  return { kind: 'ready', index: day.breaks.length }
}

export function breaksLeft(save: SaveData, today: string): number {
  return BREAKS_PER_DAY - getDay(save, today).breaks.length
}

/** Starts the next break of the day. Returns the save unchanged if one is not allowed. */
export function startBreak(save: SaveData, today: string, now: number): SaveData {
  const status = breakStatus(save, today, now)
  if (status.kind !== 'ready') return save
  const day = getDay(save, today)
  const brk: BreakRecord = { id: newId(), index: status.index, startedAt: now, picks: [], games: {} }
  return { ...save, days: { ...save.days, [today]: { ...day, breaks: [...day.breaks, brk] } } }
}

export function updateBreak(save: SaveData, today: string, id: string, fn: (b: BreakRecord) => BreakRecord): SaveData {
  const day = getDay(save, today)
  return {
    ...save,
    days: { ...save.days, [today]: { ...day, breaks: day.breaks.map((b) => (b.id === id ? fn(b) : b)) } },
  }
}

/** Games still on offer inside this break. A game picked once in a break cannot be swapped out. */
export function pickable(b: BreakRecord): GameId[] {
  if (b.picks.length >= GAMES_PER_BREAK) return []
  return ALL_GAMES.filter((id) => !b.picks.includes(id))
}

/** The picked game that is not finished yet, if any. It must be finished before anything else. */
export function inProgress(b: BreakRecord): GameId | undefined {
  return b.picks.find((id) => b.games[id]?.status !== 'done')
}

export function doneGames(b: BreakRecord): GameId[] {
  return b.picks.filter((id) => b.games[id]?.status === 'done')
}

/**
 * An open break left over from an earlier day (the app was closed mid-break) is
 * closed at the moment it was last touched, so it still counts.
 */
export function closeStaleBreaks(save: SaveData, today: string): SaveData {
  let changed = false
  const days = { ...save.days }
  for (const [key, day] of Object.entries(save.days)) {
    if (key >= today || day.breaks.every(isFinished)) continue
    changed = true
    days[key] = { ...day, breaks: day.breaks.map((b) => (isFinished(b) ? b : { ...b, endedAt: b.startedAt })) }
  }
  return changed ? { ...save, days } : save
}

export function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}
