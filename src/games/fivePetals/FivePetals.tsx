import { useCallback, useEffect, useMemo, useState, type PointerEvent } from 'react'
import { iconArt } from '../../pixel/icons'
import { Sprite } from '../../pixel/Sprite'
import type { PixelArt } from '../../pixel/canvas'
import type { GameProps } from '../types'
import { dailyAnswer, isValidWord, keyboardMarks, MAX_GUESSES, scoreGuess, WORD_LENGTH, type Mark } from './logic'

export interface FivePetalsState {
  guesses: string[]
}

const ROWS = ['qwertyuiop', 'asdfghjkl', '+zxcvbnm-']
const PRAISE = ['Unreal ✿', 'Brilliant', 'Lovely', 'Nice one', 'Phew', 'Just in time']
const MARK_WORD: Record<Mark, string> = { correct: 'right spot', present: 'in the word', absent: 'not in the word' }

// Clicking an on-screen key should not steal focus, so a physical Enter still submits.
const noFocus = (e: PointerEvent) => e.preventDefault()

const heart = iconArt('heart')
const emptyHeart: PixelArt = { ...heart, palette: { ...heart.palette, r: '#e9dde6', R: '#cbbccc', w: '#f8f1f6' } }

export function FivePetals({ dateKey, round, saved, onSave, onFinish }: GameProps<FivePetalsState>) {
  const answer = useMemo(() => dailyAnswer(dateKey, round), [dateKey, round])
  const [guesses, setGuesses] = useState<string[]>(saved?.guesses ?? [])
  const [current, setCurrent] = useState('')
  const [message, setMessage] = useState('')
  // Full letter-by-letter feedback for screen readers; sighted players read the tiles.
  const [srMessage, setSrMessage] = useState('')
  const [shake, setShake] = useState(false)
  const [revealRow, setRevealRow] = useState(-1)

  const won = guesses.at(-1) === answer
  const over = won || guesses.length >= MAX_GUESSES
  const marks = useMemo(() => keyboardMarks(guesses, answer), [guesses, answer])

  const flash = (text: string) => {
    setMessage(text)
    setSrMessage(text)
    setShake(true)
    window.setTimeout(() => setShake(false), 400)
  }

  const submit = useCallback(() => {
    if (current.length < WORD_LENGTH) return flash('Five letters, please')
    if (!isValidWord(current)) return flash('Not in our word list')
    const next = [...guesses, current]
    setGuesses(next)
    setRevealRow(next.length - 1)
    setCurrent('')
    onSave({ guesses: next })
    const marksText = scoreGuess(current, answer)
      .map((m, i) => `${current[i].toUpperCase()} ${MARK_WORD[m]}`)
      .join(', ')
    const left = MAX_GUESSES - next.length
    if (current === answer) {
      setMessage(`${PRAISE[next.length - 1]}!`)
      setSrMessage(`${PRAISE[next.length - 1]}! ${marksText}`)
    } else if (left === 0) {
      setMessage(`The word was ${answer.toUpperCase()}.`)
      setSrMessage(`${marksText}. The word was ${answer.toUpperCase()}.`)
    } else {
      setMessage(`${left} ${left === 1 ? 'heart' : 'hearts'} left`)
      setSrMessage(`${marksText}. ${left} hearts left.`)
    }
  }, [current, guesses, answer, onSave])

  const press = useCallback(
    (key: string) => {
      if (over) return
      if (key === 'enter') return submit()
      if (key === 'backspace') return setCurrent((c) => c.slice(0, -1))
      if (/^[a-z]$/.test(key)) setCurrent((c) => (c.length < WORD_LENGTH ? c + key : c))
    },
    [over, submit],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement
      if (target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return
      const key = e.key.toLowerCase()
      if (key === 'enter' || key === 'backspace' || /^[a-z]$/.test(key)) {
        e.preventDefault()
        press(key)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  const finish = () =>
    onFinish(
      won
        ? {
            won: true,
            headline: `Bloomed in ${guesses.length}/${MAX_GUESSES}`,
            detail: `${PRAISE[guesses.length - 1]}. The word was ${answer.toUpperCase()}.`,
            perfect: guesses.length <= 3,
            perfectNote: 'solved in 3 or fewer',
          }
        : { won: false, headline: `The word was ${answer.toUpperCase()}`, detail: 'Tricky one. Your lavender still grew.' },
    )

  const hearts = MAX_GUESSES - guesses.length + (won ? 1 : 0)

  return (
    <div className="five-petals">
      <div className="fp-top">
        <span className="pixel fp-title">FIVE PETALS</span>
        <span className="fp-hearts" role="img" aria-label={`${Math.max(0, hearts)} of ${MAX_GUESSES} hearts left`}>
          {Array.from({ length: MAX_GUESSES }, (_, i) => (
            <Sprite key={i} art={i < hearts ? heart : emptyHeart} />
          ))}
        </span>
      </div>

      <div className="fp-board" role="grid" aria-label="Your guesses" aria-readonly="true">
        {Array.from({ length: MAX_GUESSES }, (_, row) => {
          const word = guesses[row] ?? (row === guesses.length ? current : '')
          const scored = guesses[row] ? scoreGuess(guesses[row], answer) : null
          const isCurrent = row === guesses.length && !over
          return (
            <div
              key={row}
              role="row"
              className={`fp-row${isCurrent && shake ? ' shake' : ''}${row === revealRow ? ' reveal' : ''}`}
            >
              {Array.from({ length: WORD_LENGTH }, (_, col) => {
                const letter = word[col] ?? ''
                const mark = scored?.[col]
                return (
                  <div
                    key={col}
                    role="gridcell"
                    className={`fp-tile${mark ? ` ${mark}` : ''}${letter && !mark ? ' typed' : ''}`}
                    style={{ ['--d' as string]: `${col * 90}ms` }}
                    aria-label={letter ? `${letter.toUpperCase()}${mark ? `, ${MARK_WORD[mark]}` : ''}` : 'empty'}
                  >
                    {letter.toUpperCase()}
                    {mark === 'correct' && <i aria-hidden="true">✿</i>}
                    {mark === 'present' && <i aria-hidden="true">•</i>}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      <p className="fp-message" aria-hidden="true">
        {message}
      </p>
      <p className="visually-hidden" aria-live="polite">
        {srMessage}
      </p>

      {over ? (
        <div className="fp-end pop-in">
          <button type="button" className="btn block" onClick={finish}>
            CONTINUE ▶
          </button>
        </div>
      ) : (
        <div className="fp-keyboard" aria-label="Keyboard">
          {ROWS.map((row) => (
            <div key={row} className="fp-krow">
              {[...row].map((k) => {
                if (k === '+')
                  return (
                    <button key={k} type="button" className="fp-key wide" onPointerDown={noFocus} onClick={() => press('enter')}>
                      ENTER
                    </button>
                  )
                if (k === '-')
                  return (
                    <button key={k} type="button" className="fp-key wide" onPointerDown={noFocus} onClick={() => press('backspace')} aria-label="Delete letter">
                      DEL
                    </button>
                  )
                const m = marks[k]
                return (
                  <button
                    key={k}
                    type="button"
                    className={`fp-key${m ? ` ${m}` : ''}`}
                    onPointerDown={noFocus}
                    onClick={() => press(k)}
                    aria-label={m ? `${k}, ${MARK_WORD[m]}` : k}
                  >
                    {k.toUpperCase()}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
