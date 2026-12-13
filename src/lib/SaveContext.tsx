import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toDateKey } from './date'
import { getDay } from './session'
import { loadSave, writeSave, type DayRecord, type SaveData } from './storage'

interface SaveApi {
  save: SaveData
  today: string
  day: DayRecord
  updateDay: (fn: (day: DayRecord) => DayRecord) => void
  reset: () => void
}

const Ctx = createContext<SaveApi | null>(null)

export function SaveProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<SaveData>(() => loadSave())
  const [today, setToday] = useState(() => toDateKey())

  // Roll over to a new day if the app is left open past midnight.
  useEffect(() => {
    const check = () => setToday(toDateKey())
    const id = window.setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  const updateDay = useCallback(
    (fn: (day: DayRecord) => DayRecord) => {
      setSave((prev) => {
        const next: SaveData = { ...prev, days: { ...prev.days, [today]: fn(getDay(prev, today)) } }
        writeSave(next)
        return next
      })
    },
    [today],
  )

  const reset = useCallback(() => {
    const fresh: SaveData = { version: 1, days: {} }
    writeSave(fresh)
    setSave(fresh)
  }, [])

  const value = useMemo(
    () => ({ save, today, day: getDay(save, today), updateDay, reset }),
    [save, today, updateDay, reset],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSave(): SaveApi {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSave must be used inside <SaveProvider>')
  return ctx
}
