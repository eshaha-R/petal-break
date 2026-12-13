import { BREAKS_PER_DAY } from './breaks'
import { normalise, type BreakRecord, type DayRecord, type GameRecord, type SaveData } from './storage'

/**
 * Merging two saves (phone and PC, or local and cloud). It is commutative and
 * idempotent, so it does not matter which device syncs first or how often:
 *  - breaks are unioned by id; if two offline devices together played more than
 *    three breaks on one day, only the earliest three count,
 *  - inside a break, a finished game beats one in progress,
 *  - fertiliser earned is a union by reason id, fertiliser used a union by use id,
 *  - settings come from whichever save was changed last.
 */
export function mergeSaves(a: SaveData, b: SaveData): SaveData {
  const days: Record<string, DayRecord> = {}
  for (const key of new Set([...Object.keys(a.days), ...Object.keys(b.days)])) {
    days[key] = mergeDay(a.days[key], b.days[key])
  }
  const used = new Map([...a.fertiliserUsed, ...b.fertiliserUsed].map((u) => [u.id, u]))
  const newer = (b.updatedAt ?? 0) > (a.updatedAt ?? 0) ? b : a
  return normalise({
    version: 2,
    days,
    fertiliserEarned: { ...b.fertiliserEarned, ...a.fertiliserEarned },
    fertiliserUsed: [...used.values()].sort((x, y) => x.at - y.at || x.id.localeCompare(y.id)),
    settings: newer.settings,
    lastSeenAt: Math.max(a.lastSeenAt, b.lastSeenAt),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  })
}

function mergeDay(a: DayRecord | undefined, b: DayRecord | undefined): DayRecord {
  if (!a) return b as DayRecord
  if (!b) return a
  const byId = new Map<string, BreakRecord>()
  for (const brk of [...a.breaks, ...b.breaks]) {
    const prev = byId.get(brk.id)
    byId.set(brk.id, prev ? mergeBreak(prev, brk) : brk)
  }
  const breaks = [...byId.values()]
    .sort((x, y) => x.startedAt - y.startedAt || x.id.localeCompare(y.id))
    .slice(0, BREAKS_PER_DAY)
  const out: DayRecord = { breaks }
  const minutes = maxDefined(a.screenMinutes, b.screenMinutes)
  if (minutes !== undefined) {
    out.screenMinutes = minutes
    out.screenSource = a.screenMinutes === minutes ? a.screenSource : b.screenSource
  }
  if (a.restDone || b.restDone) out.restDone = true
  return out
}

function mergeBreak(a: BreakRecord, b: BreakRecord): BreakRecord {
  const picks = [...a.picks]
  for (const id of b.picks) if (!picks.includes(id)) picks.push(id)
  const games: BreakRecord['games'] = { ...a.games }
  for (const [id, g] of Object.entries(b.games) as [keyof typeof games, GameRecord][]) {
    const mine = games[id]
    if (!mine || (mine.status !== 'done' && g.status === 'done')) games[id] = g
  }
  const endedAt = maxDefined(a.endedAt, b.endedAt)
  return { ...a, picks, games, ...(endedAt !== undefined ? { endedAt } : {}) }
}

function maxDefined(x?: number, y?: number): number | undefined {
  if (x === undefined) return y
  if (y === undefined) return x
  return Math.max(x, y)
}

// ---- transfer codes (no account needed) --------------------------------------

const PREFIX = 'PETAL2:'

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const byte of bytes) bin += String.fromCharCode(byte)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0))
}

/** Strip in-progress game state: it is bulky and only matters on the device playing it. */
function slim(save: SaveData): SaveData {
  const days: Record<string, DayRecord> = {}
  for (const [k, d] of Object.entries(save.days)) {
    days[k] = {
      ...d,
      breaks: d.breaks.map((b) => ({
        ...b,
        games: Object.fromEntries(
          Object.entries(b.games).map(([id, g]) => [id, g?.status === 'done' ? { status: g.status, summary: g.summary } : g]),
        ),
      })),
    }
  }
  return { ...save, days }
}

/** A copy-paste code holding the whole garden. */
export function exportCode(save: SaveData): string {
  return PREFIX + toBase64Url(new TextEncoder().encode(JSON.stringify(slim(save))))
}

/** Parses a transfer code, or throws with a friendly message. */
export function importCode(code: string): SaveData {
  const trimmed = code.replace(/\s+/g, '')
  if (!trimmed.startsWith(PREFIX)) throw new Error('That does not look like a Petal Break code.')
  let parsed: unknown
  try {
    parsed = JSON.parse(new TextDecoder().decode(fromBase64Url(trimmed.slice(PREFIX.length))))
  } catch {
    throw new Error('The code seems to be cut off. Copy the whole thing and try again.')
  }
  if (!parsed || typeof parsed !== 'object' || (parsed as SaveData).version !== 2) {
    throw new Error('That code is from a different version of Petal Break.')
  }
  return normalise(parsed as SaveData)
}
