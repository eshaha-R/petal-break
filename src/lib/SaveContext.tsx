import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { breakStatus, closeStaleBreaks, trustedNow, trustedToday, type BreakStatus } from './breaks'
import { cloudEnabled, pullSave, pushSave, signIn, signOut, signUp, watchUser, type CloudUser } from './cloud'
import { applyAwards } from './growth'
import { clearSave, emptySave, loadSave, writeSave, type SaveData } from './storage'
import { mergeSaves } from './sync'

export type CloudState = 'off' | 'signed-out' | 'syncing' | 'synced' | 'error'

export interface CloudApi {
  enabled: boolean
  state: CloudState
  user: CloudUser | null
  lastSync?: number
  error?: string
  signIn: (email: string, password: string) => Promise<void>
  /** Resolves true if the account must be confirmed by email first. */
  signUp: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
  syncNow: () => void
}

interface SaveApi {
  save: SaveData
  /** Trusted date and time (never earlier than anything this save has seen). */
  today: string
  now: number
  status: BreakStatus
  update: (fn: (s: SaveData) => SaveData) => void
  /** Merge another save (transfer code) into this one. */
  mergeIn: (other: SaveData) => void
  reset: () => void
  cloud: CloudApi
}

const Ctx = createContext<SaveApi | null>(null)

function stamp(save: SaveData, clock: number, changed: boolean): SaveData {
  const lastSeenAt = Math.max(save.lastSeenAt, clock)
  return { ...save, lastSeenAt, updatedAt: changed ? Math.max(save.updatedAt, clock) : save.updatedAt }
}

/** Optional ?screentime=95 link: the hook a future automation (v3) can use to report feed minutes. */
function readScreenTimeParam(): number | null {
  try {
    const url = new URL(window.location.href)
    const raw = url.searchParams.get('screentime')
    if (raw === null) return null
    url.searchParams.delete('screentime')
    window.history.replaceState(null, '', url.toString())
    const n = Math.round(Number(raw))
    return Number.isFinite(n) && n >= 0 && n <= 24 * 60 ? n : null
  } catch {
    return null
  }
}

export function SaveProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSave()
    const now = trustedNow(loaded)
    let s = closeStaleBreaks(loaded, trustedToday(loaded))
    const minutes = typeof window === 'undefined' ? null : readScreenTimeParam()
    if (minutes !== null) {
      const key = trustedToday(s)
      const day = s.days[key] ?? { breaks: [] }
      s = { ...s, days: { ...s.days, [key]: { ...day, screenMinutes: minutes, screenSource: 'link' } } }
      s = stamp(s, now, true)
    }
    s = stamp(s, now, false)
    writeSave(s)
    return s
  })
  const [clock, setClock] = useState(() => Date.now())

  // Tick once every 20s and whenever the app comes back to the foreground.
  useEffect(() => {
    const tick = () => setClock(Date.now())
    const id = window.setInterval(tick, 20_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  const now = trustedNow(save, clock)
  const today = trustedToday(save, clock)

  // Remember the latest time seen (clock-rollback guard) and close yesterday's open break.
  useEffect(() => {
    setSave((prev) => {
      const closed = closeStaleBreaks(prev, today)
      if (closed === prev && prev.lastSeenAt >= clock - 60_000) return prev
      const next = stamp(closed, clock, closed !== prev)
      writeSave(next)
      return next
    })
  }, [clock, today])

  const dirty = useRef(false)

  const update = useCallback(
    (fn: (s: SaveData) => SaveData) => {
      setSave((prev) => {
        const t = Date.now()
        const key = trustedToday(prev, t)
        const next = stamp(applyAwards(fn(prev), key, trustedNow(prev, t)), t, true)
        writeSave(next)
        dirty.current = true
        return next
      })
    },
    [],
  )

  const mergeIn = useCallback((other: SaveData) => update((prev) => mergeSaves(prev, other)), [update])

  const reset = useCallback(() => {
    clearSave()
    const fresh = stamp(emptySave(), Date.now(), true)
    writeSave(fresh)
    setSave(fresh)
  }, [])

  // ---- cloud sync -----------------------------------------------------------

  const [user, setUser] = useState<CloudUser | null>(null)
  const [cloudState, setCloudState] = useState<CloudState>(cloudEnabled ? 'signed-out' : 'off')
  const [lastSync, setLastSync] = useState<number>()
  const [cloudError, setCloudError] = useState<string>()
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  }, [save])
  const syncing = useRef(false)

  const syncNow = useCallback(async () => {
    if (!user || syncing.current) return
    syncing.current = true
    setCloudState('syncing')
    try {
      const remote = await pullSave(user.id)
      const merged = remote ? mergeSaves(saveRef.current, remote) : saveRef.current
      dirty.current = false
      setSave((prev) => {
        // keep anything that changed locally while the request was in flight
        const next = mergeSaves(prev, merged)
        writeSave(next)
        return next
      })
      await pushSave(user.id, merged)
      setLastSync(Date.now())
      setCloudError(undefined)
      setCloudState('synced')
    } catch (e) {
      setCloudError(navigator.onLine === false ? 'You are offline. It will sync when you are back.' : String((e as Error).message ?? e))
      setCloudState('error')
    } finally {
      syncing.current = false
    }
  }, [user])

  useEffect(() => {
    if (!cloudEnabled) return
    let stop: (() => void) | undefined
    let alive = true
    watchUser((u) => {
      if (!alive) return
      setUser(u)
      setCloudState(u ? 'syncing' : 'signed-out')
    }).then((s) => {
      stop = s
      if (!alive) s()
    }, () => setCloudState('error'))
    return () => {
      alive = false
      stop?.()
    }
  }, [])

  // Sync on sign-in and whenever the app comes back to the foreground.
  useEffect(() => {
    if (!user) return
    void syncNow()
    const onVisible = () => document.visibilityState === 'visible' && void syncNow()
    const onOnline = () => void syncNow()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [user, syncNow])

  // Push local changes a few seconds after they happen.
  useEffect(() => {
    if (!user || !dirty.current) return
    const id = window.setTimeout(() => void syncNow(), 4000)
    return () => window.clearTimeout(id)
  }, [save, user, syncNow])

  const cloud = useMemo<CloudApi>(
    () => ({
      enabled: cloudEnabled,
      state: cloudState,
      user,
      lastSync,
      error: cloudError,
      signIn,
      signUp,
      signOut: async () => {
        await signOut()
        setUser(null)
        setCloudState('signed-out')
      },
      syncNow: () => void syncNow(),
    }),
    [cloudState, user, lastSync, cloudError, syncNow],
  )

  const value = useMemo(
    () => ({ save, today, now, status: breakStatus(save, today, now), update, mergeIn, reset, cloud }),
    [save, today, now, update, mergeIn, reset, cloud],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSave(): SaveApi {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSave must be used inside <SaveProvider>')
  return ctx
}
