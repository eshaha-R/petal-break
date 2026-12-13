import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Sprite } from '../../pixel/Sprite'
import { PixelGroup } from '../../pixel/Sprite'
import type { GameProps } from '../types'
import { BACKDROP_NAMES, dailyScene, hitTarget, ICON, itemLabel, SCENE_H, SCENE_W, tintedArt } from './scene'

export interface PeekABloomState {
  found: number[]
  misses: number
  hints: number
  elapsed: number
}

export const TIME_LIMIT = 180
export const PERFECT_MISSES = 2

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function PeekABloom({ dateKey, round, saved, onSave, onFinish }: GameProps<PeekABloomState>) {
  const scene = useMemo(() => dailyScene(dateKey, round), [dateKey, round])
  const { targets } = scene
  const [found, setFound] = useState<number[]>(saved?.found ?? [])
  const [misses, setMisses] = useState(saved?.misses ?? 0)
  const [hints, setHints] = useState(saved?.hints ?? 0)
  const [elapsed, setElapsed] = useState(saved?.elapsed ?? 0)
  const [hint, setHint] = useState<{ x: number; y: number } | null>(null)
  const [miss, setMiss] = useState<{ x: number; y: number; n: number } | null>(null)
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)
  const [message, setMessage] = useState('')
  const boardRef = useRef<SVGSVGElement>(null)
  const latest = useRef({ found, misses, hints, elapsed })
  useEffect(() => {
    latest.current = { found, misses, hints, elapsed }
  }, [found, misses, hints, elapsed])

  const allFound = found.length === targets.length
  const timeUp = elapsed >= TIME_LIMIT
  const over = allFound || timeUp

  useEffect(() => {
    if (over) return
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setElapsed((e) => {
        const next = Math.min(TIME_LIMIT, e + 1)
        if (next % 5 === 0 || next === TIME_LIMIT) onSave({ ...latest.current, elapsed: next })
        return next
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [over, onSave])

  const tap = (x: number, y: number) => {
    if (over) return
    const i = hitTarget(scene, x, y, found)
    if (i >= 0) {
      const next = [...found, i]
      setFound(next)
      setHint(null)
      onSave({ found: next, misses, hints, elapsed })
      const left = targets.length - next.length
      setMessage(left ? `Found the ${itemLabel(targets[i])}! ${left} to go.` : `Found the ${itemLabel(targets[i])}! That's all six.`)
    } else {
      const n = misses + 1
      setMisses(n)
      setMiss({ x, y, n })
      onSave({ found, misses: n, hints, elapsed })
      setMessage('Not one of the six. Look again.')
    }
  }

  const pointToScene = (clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect) return null
    return { x: ((clientX - rect.left) / rect.width) * SCENE_W, y: ((clientY - rect.top) / rect.height) * SCENE_H }
  }

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    const p = pointToScene(e.clientX, e.clientY)
    if (p) tap(p.x, p.y)
  }

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? 12 : 4
    const moves: Record<string, [number, number]> = {
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
    }
    const cur = cursor ?? { x: SCENE_W / 2, y: SCENE_H / 2 }
    if (moves[e.key]) {
      e.preventDefault()
      setCursor({
        x: Math.max(0, Math.min(SCENE_W, cur.x + moves[e.key][0])),
        y: Math.max(0, Math.min(SCENE_H, cur.y + moves[e.key][1])),
      })
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setCursor(cur)
      tap(cur.x, cur.y)
    }
  }

  const askHint = () => {
    const left = targets.map((_, i) => i).filter((i) => !found.includes(i))
    if (!left.length) return
    const t = targets[left[0]]
    // a loose circle around it, not exactly centred, so it still takes a look
    const jx = ((t.x * 7 + hints * 5) % 13) - 6
    const jy = ((t.y * 5 + hints * 3) % 13) - 6
    const h = hints + 1
    setHints(h)
    setHint({ x: t.x + ICON / 2 + jx, y: t.y + ICON / 2 + jy })
    onSave({ found, misses, hints: h, elapsed })
    setMessage(`The ${itemLabel(t)} is somewhere inside the circle.`)
  }

  const perfect = allFound && hints === 0 && misses <= PERFECT_MISSES
  const finish = () =>
    onFinish(
      allFound
        ? {
            won: true,
            headline: `All six found`,
            detail: `${BACKDROP_NAMES[scene.backdrop]}, ${misses} wrong ${misses === 1 ? 'tap' : 'taps'}${hints ? `, ${hints} ${hints === 1 ? 'hint' : 'hints'}` : ''}.`,
            perfect,
            perfectNote: 'no hints, two wrong taps at most',
          }
        : {
            won: false,
            headline: `Found ${found.length} of 6`,
            detail: `${BACKDROP_NAMES[scene.backdrop]}. Time's up, and the sunflowers still got water.`,
          },
    )

  return (
    <div className="peek-a-bloom">
      <div className="pb-top">
        <span className="pixel pb-title">PEEK-A-BLOOM</span>
        <span className="chip">{BACKDROP_NAMES[scene.backdrop]}</span>
      </div>

      <div
        className="vine sun"
        role="progressbar"
        aria-label="Time"
        aria-valuemin={0}
        aria-valuemax={TIME_LIMIT}
        aria-valuenow={elapsed}
        aria-valuetext={`${fmt(TIME_LIMIT - elapsed)} left`}
      >
        <span style={{ width: `${(elapsed / TIME_LIMIT) * 100}%` }} />
        <em className="pixel">{fmt(TIME_LIMIT - elapsed)}</em>
      </div>

      <svg
        ref={boardRef}
        className={`pb-scene${over ? ' over' : ''}`}
        viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        shapeRendering="crispEdges"
        tabIndex={0}
        role="application"
        aria-label="Hidden object picture. Tap an object to pick it. With a keyboard, move the cursor with the arrow keys (hold Shift for bigger steps) and press Enter."
        onPointerDown={onPointerDown}
        onKeyDown={onKey}
      >
        <PixelGroup art={scene.art} />
        <g shapeRendering="geometricPrecision" pointerEvents="none">
          {found.map((i) => (
            <circle
              key={i}
              className="pb-found"
              cx={targets[i].x + ICON / 2}
              cy={targets[i].y + ICON / 2}
              r={10}
            />
          ))}
          {timeUp &&
            targets.map((t, i) =>
              found.includes(i) ? null : <circle key={i} className="pb-missed" cx={t.x + ICON / 2} cy={t.y + ICON / 2} r={10} />,
            )}
          {hint && !over && <circle className="pb-hint" cx={hint.x} cy={hint.y} r={20} />}
          {miss && !over && (
            <text key={miss.n} className="pb-miss" x={miss.x} y={miss.y + 3} textAnchor="middle">
              ×
            </text>
          )}
          {cursor && !over && (
            <g className="pb-cursor">
              <circle cx={cursor.x} cy={cursor.y} r={6} />
              <line x1={cursor.x - 9} y1={cursor.y} x2={cursor.x + 9} y2={cursor.y} />
              <line x1={cursor.x} y1={cursor.y - 9} x2={cursor.x} y2={cursor.y + 9} />
            </g>
          )}
        </g>
      </svg>

      <ul className="pb-list" aria-label="Objects to find">
        {targets.map((t, i) => (
          <li key={i} className={found.includes(i) ? 'found' : ''}>
            <Sprite art={tintedArt(t)} label={`${itemLabel(t)}${found.includes(i) ? ', found' : ''}`} />
          </li>
        ))}
      </ul>

      <div className="pb-bar">
        <span className="chip">
          Misses <strong>{misses}</strong>
        </span>
        {!over && (
          <button type="button" className="btn ghost small" onClick={askHint}>
            HINT
          </button>
        )}
      </div>

      <p className="pb-message" aria-live="polite">
        {message}
      </p>

      {over && (
        <div className="pop-in pb-end">
          {perfect && <p className="pixel">Eagle eyes ✦</p>}
          <button type="button" className="btn block" onClick={finish}>
            CONTINUE ▶
          </button>
        </div>
      )}
    </div>
  )
}
