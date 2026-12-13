import { ALL_GAMES, type GameId, type GameSummary } from '../games/types'

export interface GameRecord {
  status: 'playing' | 'done'
  /** Game-specific in-progress state, so a closed tab resumes where it left off. */
  state?: unknown
  summary?: GameSummary
}

/** One of the (up to three) breaks in a day. */
export interface BreakRecord {
  /** Random id, so saves from two devices can be merged without clashes. */
  id: string
  /** 0, 1 or 2: which break of the day this is. Seeds that break's puzzles. */
  index: number
  startedAt: number
  endedAt?: number
  /** Games in the order the player picked them. */
  picks: GameId[]
  games: Partial<Record<GameId, GameRecord>>
}

export interface DayRecord {
  breaks: BreakRecord[]
  /** Self-reported minutes on Instagram / YouTube / other feeds that day. */
  screenMinutes?: number
  /** Where screenMinutes came from. 'link' is the v3 hook (an automation opening ?screentime=N). */
  screenSource?: 'manual' | 'link'
  /** The phone-down rest was completed that day. */
  restDone?: boolean
}

export type FertiliserReason = 'spread' | 'rest' | 'perfect'

export interface FertiliserUse {
  id: string
  at: number
  date: string
  game: GameId
}

export interface Settings {
  /** Minimum minutes between the end of one break and the start of the next. 0 = off. */
  minGapMinutes: number
  /**
   * Lowering the gap only applies from the next day, so it cannot be used to
   * unlock a break right now. Raising it applies immediately.
   */
  pendingGap?: { minutes: number; from: string }
}

export interface SaveData {
  version: 2
  days: Record<string, DayRecord>
  /** Fertiliser earned, keyed by a unique reason id so nothing is awarded twice. */
  fertiliserEarned: Record<string, { at: number; reason: FertiliserReason }>
  fertiliserUsed: FertiliserUse[]
  settings: Settings
  /** Latest wall-clock time this save has seen. Guards against winding the clock back. */
  lastSeenAt: number
  updatedAt: number
}

export const STORAGE_KEY = 'petal-break:v2'
const V1_KEY = 'petal-break:v1'
export const DEFAULT_GAP = 60

export function emptySave(): SaveData {
  return {
    version: 2,
    days: {},
    fertiliserEarned: {},
    fertiliserUsed: [],
    settings: { minGapMinutes: DEFAULT_GAP },
    lastSeenAt: 0,
    updatedAt: 0,
  }
}

export function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// ---- v1 -> v2 migration ------------------------------------------------------

interface V1Day {
  order?: GameId[]
  games?: Partial<Record<GameId, GameRecord>>
  sessionDone?: boolean
  finishedAt?: number
}

/** Phase 1 had one fixed session per day; it becomes break 0 of that day. */
export function migrateV1(raw: { days?: Record<string, V1Day> }): SaveData {
  const save = emptySave()
  for (const [key, day] of Object.entries(raw.days ?? {})) {
    const picks = (day.order ?? []).filter((id) => ALL_GAMES.includes(id) && day.games?.[id])
    if (picks.length === 0) continue
    const [y, m, d] = key.split('-').map(Number)
    const noon = new Date(y, m - 1, d, 12).getTime()
    save.days[key] = {
      breaks: [
        {
          id: `v1-${key}`,
          index: 0,
          startedAt: noon,
          endedAt: day.finishedAt ?? noon,
          picks,
          games: day.games ?? {},
        },
      ],
    }
  }
  return save
}

/** Fill in fields that older or hand-edited saves might be missing. */
export function normalise(input: Partial<SaveData>): SaveData {
  const base = emptySave()
  const days: Record<string, DayRecord> = {}
  for (const [k, d] of Object.entries(input.days ?? {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !d || typeof d !== 'object') continue
    days[k] = { ...d, breaks: Array.isArray(d.breaks) ? d.breaks : [] }
  }
  return {
    ...base,
    ...input,
    version: 2,
    days,
    fertiliserEarned: { ...(input.fertiliserEarned ?? {}) },
    fertiliserUsed: Array.isArray(input.fertiliserUsed) ? input.fertiliserUsed : [],
    settings: { ...base.settings, ...(input.settings ?? {}) },
    lastSeenAt: Number(input.lastSeenAt) || 0,
    updatedAt: Number(input.updatedAt) || 0,
  }
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function loadSave(storage: Partial<Store> | undefined = globalThis.localStorage): SaveData {
  try {
    const raw = storage?.getItem?.(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as SaveData
      if (parsed?.version === 2 && typeof parsed.days === 'object') return normalise(parsed)
      return emptySave()
    }
    const old = storage?.getItem?.(V1_KEY)
    if (old) {
      const parsed = JSON.parse(old)
      if (parsed?.version === 1 && typeof parsed.days === 'object') return migrateV1(parsed)
    }
  } catch {
    // fall through
  }
  return emptySave()
}

export function writeSave(data: SaveData, storage: Partial<Store> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem?.(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Private mode or quota: the app still works for this visit.
  }
}

export function clearSave(storage: Partial<Store> | undefined = globalThis.localStorage): void {
  storage?.removeItem?.(STORAGE_KEY)
  storage?.removeItem?.(V1_KEY)
}
