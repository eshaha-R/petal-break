import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { GameProps } from '../types'
import { dailyLeafHunt, lineBetween, matchSelection, type Cell } from './generator'

export interface LeafHuntState {
  found: string[]
  elapsed: number // seconds
}

export const TIME_LIMIT = 240
const CAPSULES = ['#cdb9f4', '#f8bdd3', '#b7e9d1', '#ffd2b5', '#bfe0f6', '#fbe8a6', '#e8c6f2', '#c9ecb4']

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function LeafHunt({ dateKey, round, saved, onSave, onFinish }: GameProps<LeafHuntState>) {
  const puzzle = useMemo(() => dailyLeafHunt(dateKey, round), [dateKey, round])
  const { size, grid, placements, words, theme } = puzzle
  const [found, setFound] = useState<string[]>(saved?.found ?? [])
  const [elapsed, setElapsed] = useState(saved?.elapsed ?? 0)
  const [anchor, setAnchor] = useState<Cell | null>(null)
  const [end, setEnd] = useState<Cell | null>(null)
  const [dragging, setDragging] = useState(false)
  const [focus, setFocus] = useState<Cell>([0, 0])
  const [message, setMessage] = useState('')
  const boardRef = useRef<HTMLDivElement>(null)
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([])
  const latest = useRef({ found, elapsed })
  useEffect(() => {
    latest.current = { found, elapsed }
  }, [found, elapsed])

  const allFound = found.length === words.length
  const timeUp = elapsed >= TIME_LIMIT
  const over = allFound || timeUp

  // Gentle timer: pauses while the tab is hidden, saves every few seconds.
  useEffect(() => {
    if (over) return
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setElapsed((e) => {
        const next = Math.min(TIME_LIMIT, e + 1)
        if (next % 5 === 0 || next === TIME_LIMIT) onSave({ found: latest.current.found, elapsed: next })
        return next
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [over, onSave])

  const snapLine = (a: Cell, b: Cell): Cell[] => {
    // Snap a drag to the nearest of the 8 directions so slightly wobbly swipes still work.
    const dr = b[0] - a[0]
    const dc = b[1] - a[1]
    if (dr === 0 && dc === 0) return [a]
    const angle = Math.round(Math.atan2(dr, dc) / (Math.PI / 4)) * (Math.PI / 4)
    const sr = Math.round(Math.sin(angle))
    const sc = Math.round(Math.cos(angle))
    let len = Math.max(Math.abs(dr), Math.abs(dc))
    while (len > 0) {
      const r = a[0] + sr * len
      const c = a[1] + sc * len
      if (r >= 0 && r < size && c >= 0 && c < size) break
      len--
    }
    return lineBetween(a, [a[0] + sr * len, a[1] + sc * len]) ?? [a]
  }

  const tryLine = (cells: Cell[]) => {
    const hit = matchSelection(cells, placements)
    if (hit && !found.includes(hit.word)) {
      const next = [...found, hit.word]
      setFound(next)
      onSave({ found: next, elapsed })
      setMessage(next.length === words.length ? `Found ${hit.word}! That's all of them.` : `Found ${hit.word}! ${words.length - next.length} to go.`)
    } else if (cells.length > 1) {
      setMessage(hit ? `${hit.word} is already circled.` : 'Not one of today’s words.')
    }
  }

  const cellAt = (e: PointerEvent): Cell | null => {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect) return null
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * size)
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * size)
    if (r < 0 || r >= size || c < 0 || c >= size) return null
    return [r, c]
  }

  const tapCell = (cell: Cell) => {
    if (anchor && !dragging && (anchor[0] !== cell[0] || anchor[1] !== cell[1])) {
      const line = lineBetween(anchor, cell)
      if (line) tryLine(line)
      else setMessage('Pick a letter in a straight line.')
      setAnchor(null)
      setEnd(null)
    } else if (anchor && anchor[0] === cell[0] && anchor[1] === cell[1]) {
      setAnchor(null)
      setEnd(null)
    } else {
      setAnchor(cell)
      setEnd(cell)
      setMessage(`Started at ${grid[cell[0]][cell[1]]}. Now pick the last letter.`)
    }
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (over) return
    const cell = cellAt(e)
    if (!cell) return
    e.preventDefault()
    boardRef.current?.setPointerCapture(e.pointerId)
    if (anchor) {
      // second tap of tap-tap mode
      tapCell(cell)
      return
    }
    setAnchor(cell)
    setEnd(cell)
    setDragging(true)
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || !anchor) return
    const cell = cellAt(e)
    if (cell) setEnd(cell)
  }

  const onPointerUp = () => {
    if (!dragging || !anchor || !end) return
    setDragging(false)
    if (anchor[0] === end[0] && anchor[1] === end[1]) {
      // a tap, not a drag: keep the anchor for tap-tap mode
      setMessage(`Started at ${grid[anchor[0]][anchor[1]]}. Now pick the last letter.`)
      return
    }
    tryLine(snapLine(anchor, end))
    setAnchor(null)
    setEnd(null)
  }

  const onCellKey = (e: KeyboardEvent, cell: Cell) => {
    const moves: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    }
    if (moves[e.key]) {
      e.preventDefault()
      const r = Math.max(0, Math.min(size - 1, cell[0] + moves[e.key][0]))
      const c = Math.max(0, Math.min(size - 1, cell[1] + moves[e.key][1]))
      setFocus([r, c])
      cellRefs.current[r * size + c]?.focus()
      if (anchor) setEnd([r, c])
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!over) tapCell(cell)
    } else if (e.key === 'Escape') {
      setAnchor(null)
      setEnd(null)
    }
  }

  const preview = anchor && end ? snapLine(anchor, end) : null
  const missed = timeUp ? placements.filter((p) => !found.includes(p.word)) : []

  const finish = () =>
    onFinish(
      allFound
        ? {
            won: true,
            headline: `All ${words.length} leaves found`,
            detail: `${theme.emoji} ${theme.name}, in ${fmt(elapsed)}.`,
            perfect: true,
            perfectNote: 'every word before the vine filled',
          }
        : { won: false, headline: `Found ${found.length} of ${words.length}`, detail: `${theme.emoji} ${theme.name}. The vine ran out of time, and that's fine.` },
    )

  return (
    <div className="leaf-hunt">
      <div className="lh-top">
        <span className="pixel lh-title">LEAF HUNT</span>
        <span className="chip lh-theme">
          {theme.emoji} {theme.name}
        </span>
      </div>

      <div
        className="vine"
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

      <div
        ref={boardRef}
        className={`lh-board${over ? ' over' : ''}`}
        style={{ ['--n' as string]: size }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          setDragging(false)
          setAnchor(null)
          setEnd(null)
        }}
        role="grid"
        aria-label={`Letter grid, ${size} by ${size}. Use arrow keys to move and Enter on the first and last letter of a word.`}
      >
        <svg className="lh-capsules" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          {placements.map((p) => {
            const i = found.indexOf(p.word)
            if (i < 0 && !missed.includes(p)) return null
            const [a, b] = [p.cells[0], p.cells[p.cells.length - 1]]
            const color = i < 0 ? '#e4dcd6' : CAPSULES[i % CAPSULES.length]
            return <Capsule key={p.word} a={a} b={b} color={color} dashed={i < 0} />
          })}
          {preview && <Capsule a={preview[0]} b={preview[preview.length - 1]} color="rgba(255,255,255,0.55)" />}
        </svg>
        {grid.map((row, r) => (
          <div role="row" key={r} className="lh-row">
            {row.map((letter, c) => {
              const isFocus = focus[0] === r && focus[1] === c
              const isAnchor = anchor?.[0] === r && anchor?.[1] === c
              return (
                <button
                  key={c}
                  ref={(el) => {
                    cellRefs.current[r * size + c] = el
                  }}
                  type="button"
                  role="gridcell"
                  className={`lh-cell${isAnchor ? ' anchor' : ''}`}
                  tabIndex={isFocus ? 0 : -1}
                  onFocus={() => setFocus([r, c])}
                  onKeyDown={(e) => onCellKey(e, [r, c])}
                  aria-label={`${letter}, row ${r + 1}, column ${c + 1}${isAnchor ? ', selected' : ''}`}
                >
                  {letter}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <ul className="lh-words" aria-label="Words to find">
        {words.map((w) => {
          const i = found.indexOf(w)
          return (
            <li
              key={w}
              className={i >= 0 ? 'found' : ''}
              style={i >= 0 ? { ['--chip' as string]: CAPSULES[i % CAPSULES.length] } : undefined}
            >
              {w}
              <span className="visually-hidden">{i >= 0 ? ' (found)' : ''}</span>
            </li>
          )
        })}
      </ul>

      <p className="lh-message" aria-live="polite">
        {message}
      </p>

      {over && (
        <div className="lh-end pop-in">
          <button type="button" className="btn block" onClick={finish}>
            CONTINUE ▶
          </button>
        </div>
      )}
    </div>
  )
}

function Capsule({ a, b, color, dashed }: { a: Cell; b: Cell; color: string; dashed?: boolean }) {
  const [x1, y1, x2, y2] = [a[1] + 0.5, a[0] + 0.5, b[1] + 0.5, b[0] + 0.5]
  return (
    <g strokeLinecap="round">
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3a2e4f" strokeWidth={0.86} />
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={0.72}
        strokeDasharray={dashed ? '0.18 0.12' : undefined}
      />
    </g>
  )
}
