import { useEffect, useRef, useState } from 'react'
import { getDay } from '../lib/breaks'
import { REST_MINUTES } from '../lib/growth'
import { useSave } from '../lib/SaveContext'
import { iconArt } from '../pixel/icons'
import { Sprite } from '../pixel/Sprite'

type Phase = { kind: 'idle' } | { kind: 'resting'; startedAt: number } | { kind: 'done'; earned: boolean } | { kind: 'stopped'; why: string }

const TOTAL = REST_MINUTES * 60
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

interface WakeLockLike {
  release: () => Promise<void>
}

/**
 * A phone-down rest. A web page cannot see other apps, so the rule is simple and
 * checkable: the page must stay on screen and untouched for the whole time. Leaving
 * the app, locking the phone or touching the screen ends it. The screen is kept
 * awake with the Wake Lock API where the browser supports it.
 */
export function RestView({ onBack }: { onBack: () => void }) {
  const { save, today, update } = useSave()
  const already = Boolean(getDay(save, today).restDone)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [left, setLeft] = useState(TOTAL)
  const lock = useRef<WakeLockLike | null>(null)
  const wasDone = useRef(already)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => headingRef.current?.focus(), [phase.kind])

  useEffect(() => {
    if (phase.kind !== 'resting') return
    const stop = (why: string) => setPhase({ kind: 'stopped', why })
    const onVisibility = () => document.visibilityState === 'hidden' && stop('The app went into the background (or the screen locked).')
    const onTouch = () => stop('The screen was touched.')
    const arm = window.setTimeout(() => {
      document.addEventListener('pointerdown', onTouch, true)
      document.addEventListener('keydown', onTouch, true)
    }, 600)
    document.addEventListener('visibilitychange', onVisibility)
    const tick = window.setInterval(() => {
      const remaining = TOTAL - Math.floor((Date.now() - phase.startedAt) / 1000)
      setLeft(Math.max(0, remaining))
      if (remaining <= 0) {
        update((s) => {
          const d = getDay(s, today)
          return { ...s, days: { ...s.days, [today]: { ...d, restDone: true } } }
        })
        setPhase({ kind: 'done', earned: !wasDone.current })
      }
    }, 1000)
    return () => {
      window.clearTimeout(arm)
      window.clearInterval(tick)
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('pointerdown', onTouch, true)
      document.removeEventListener('keydown', onTouch, true)
    }
  }, [phase, today, update])

  useEffect(() => {
    if (phase.kind === 'resting') return
    lock.current?.release().catch(() => {})
    lock.current = null
  }, [phase.kind])

  const start = async () => {
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockLike> } }).wakeLock
      lock.current = (await wl?.request('screen')) ?? null
    } catch {
      lock.current = null
    }
    wasDone.current = already
    setLeft(TOTAL)
    setPhase({ kind: 'resting', startedAt: Date.now() })
  }

  if (phase.kind === 'resting') {
    return (
      <div className="rest-view resting" aria-live="off">
        <h2 ref={headingRef} tabIndex={-1} className="visually-hidden">
          Resting
        </h2>
        <div className="rest-moon">
          <Sprite art={iconArt('moon')} />
          <Sprite art={iconArt('bunny')} className="rest-bunny" />
        </div>
        <p className="pixel rest-time" role="timer" aria-label={`${fmt(left)} left`}>
          {fmt(left)}
        </p>
        <p className="rest-hint">Shh… phone face up, screen on. Touching the screen ends the rest.</p>
      </div>
    )
  }

  return (
    <div className="screen-pad stack">
      <section className="card pop-in">
        <h2 ref={headingRef} tabIndex={-1}>
          {phase.kind === 'done' ? 'Lovely rest ✿' : phase.kind === 'stopped' ? 'Rest ended early' : 'Phone-down rest'}
        </h2>
        {phase.kind === 'idle' && (
          <>
            <p className="tight">
              Put your phone face up somewhere and leave it for {REST_MINUTES} minutes. Read, stretch, make tea, talk to
              someone.
            </p>
            <p className="tight small muted">
              {already
                ? 'You already earned today’s fertiliser from a rest, but resting again is always nice.'
                : 'Finish it and you earn one fertiliser (once a day).'}{' '}
              Leaving the app, locking the screen or touching it ends the rest.
            </p>
          </>
        )}
        {phase.kind === 'done' && (
          <p className="tight">{!phase.earned ? 'Fifteen quiet minutes. Well done.' : '🌱 +1 fertiliser. Feed a plant from your garden.'}</p>
        )}
        {phase.kind === 'stopped' && (
          <p className="tight">
            {phase.why} No worries, you can try again whenever you like.
          </p>
        )}
      </section>
      {phase.kind !== 'done' && (
        <button type="button" className="btn block" onClick={start}>
          🌙 {phase.kind === 'stopped' ? 'TRY AGAIN' : `START ${REST_MINUTES} MIN`}
        </button>
      )}
      <button type="button" className="btn ghost block" onClick={onBack}>
        BACK TO MY GARDEN
      </button>
    </div>
  )
}
