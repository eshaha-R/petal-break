import type { GameId, GameSummary } from '../games/types'

export interface GameRecord {
  status: 'playing' | 'done'
  /** Game-specific in-progress state, so a closed tab resumes where it left off. */
  state?: unknown
  summary?: GameSummary
}

export interface DayRecord {
  order: GameId[]
  games: Partial<Record<GameId, GameRecord>>
  sessionDone?: boolean
  finishedAt?: number
}

export interface SaveData {
  version: 1
  days: Record<string, DayRecord>
}

const KEY = 'petal-break:v1'

export function emptySave(): SaveData {
  return { version: 1, days: {} }
}

export function loadSave(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): SaveData {
  try {
    const raw = storage?.getItem(KEY)
    if (!raw) return emptySave()
    const parsed = JSON.parse(raw) as SaveData
    if (parsed?.version !== 1 || typeof parsed.days !== 'object') return emptySave()
    return parsed
  } catch {
    return emptySave()
  }
}

export function writeSave(data: SaveData, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(KEY, JSON.stringify(data))
  } catch {
    // Private mode or quota: the app still works for this visit.
  }
}

export function clearSave(storage: Pick<Storage, 'removeItem'> | undefined = globalThis.localStorage): void {
  storage?.removeItem(KEY)
}
