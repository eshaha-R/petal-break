import { useEffect, useMemo, useRef, useState } from 'react'
import { ICON_LABELS, iconArt } from '../../pixel/icons'
import { Sprite } from '../../pixel/Sprite'
import type { GameProps } from '../types'
import { dailyDeck, PAIRS, PERFECT_MOVES, rating } from './deck'

export interface TwinBloomsState {
  matched: number[]
  moves: number
}

const FACE_COLORS = ['var(--lavender)', 'var(--mint)', 'var(--peach)', 'var(--blue)', 'var(--butter)', 'var(--pink)']
const back = iconArt('flower')
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

export function TwinBlooms({ dateKey, round, saved, onSave, onFinish }: GameProps<TwinBloomsState>) {
  const deck = useMemo(() => dailyDeck(dateKey, round), [dateKey, round])
  const [matched, setMatched] = useState<number[]>(saved?.matched ?? [])
  const [moves, setMoves] = useState(saved?.moves ?? 0)
  const [flipped, setFlipped] = useState<number[]>([])
  const [message, setMessage] = useState('')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const over = matched.length === deck.length
  const colorOf = useMemo(() => {
    const order = [...new Set(deck.map((c) => c.icon))]
    return (icon: string) => FACE_COLORS[order.indexOf(icon as never) % FACE_COLORS.length]
  }, [deck])

  const flip = (id: number) => {
    if (over || flipped.length === 2 || flipped.includes(id) || matched.includes(id)) return
    const next = [...flipped, id]
    setFlipped(next)
    const card = deck[id]
    if (next.length === 1) {
      setMessage(`${cap(ICON_LABELS[card.icon])}… find its twin.`)
      return
    }
    const nextMoves = moves + 1
    setMoves(nextMoves)
    const [a, b] = next.map((i) => deck[i])
    if (a.icon === b.icon) {
      const nextMatched = [...matched, ...next]
      setMatched(nextMatched)
      setFlipped([])
      onSave({ matched: nextMatched, moves: nextMoves })
      setMessage(
        nextMatched.length === deck.length
          ? `All pairs found in ${nextMoves} moves!`
          : `A pair of ${ICON_LABELS[a.icon]}! ${PAIRS - nextMatched.length / 2} to go.`,
      )
    } else {
      onSave({ matched, moves: nextMoves })
      setMessage(`${cap(ICON_LABELS[b.icon])}. Not a match, try again.`)
      timer.current = window.setTimeout(() => setFlipped([]), 850)
    }
  }

  const finish = () =>
    onFinish({
      won: true,
      headline: `All pairs in ${moves} moves`,
      detail: `${rating(moves)}.`,
      perfect: moves <= PERFECT_MOVES,
      perfectNote: `${PERFECT_MOVES} moves or fewer`,
    })

  return (
    <div className="twin-blooms">
      <div className="tb-top">
        <span className="pixel tb-title">TWIN BLOOMS</span>
        <span className="chip">
          Moves <strong>{moves}</strong>
        </span>
      </div>

      <div className="tb-grid" role="grid" aria-label="Cards">
        {[0, 1, 2, 3].map((row) => (
          <div role="row" key={row} className="tb-row">
            {deck.slice(row * 4, row * 4 + 4).map((card) => {
              const up = flipped.includes(card.id) || matched.includes(card.id)
              const isMatched = matched.includes(card.id)
              return (
                <button
                  key={card.id}
                  type="button"
                  role="gridcell"
                  className={`tb-card${up ? ' up' : ''}${isMatched ? ' matched' : ''}`}
                  onClick={() => flip(card.id)}
                  aria-label={`Card ${card.id + 1}, ${up ? ICON_LABELS[card.icon] : 'face down'}${isMatched ? ', matched' : ''}`}
                  aria-disabled={isMatched || undefined}
                >
                  <span className="tb-inner">
                    <span className="tb-back" aria-hidden="true">
                      <Sprite art={back} />
                    </span>
                    <span className="tb-face" style={{ background: colorOf(card.icon) }} aria-hidden="true">
                      <Sprite art={iconArt(card.icon)} />
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <p className="tb-message" aria-live="polite">
        {message}
      </p>

      {over && (
        <div className="pop-in tb-end">
          <p className="pixel">{rating(moves)}</p>
          <button type="button" className="btn block" onClick={finish}>
            CONTINUE ▶
          </button>
        </div>
      )}
    </div>
  )
}
