import { useEffect, useRef, useState, type ReactElement } from 'react'
import { FivePetals } from '../games/fivePetals/FivePetals'
import { LeafHunt } from '../games/leafHunt/LeafHunt'
import { PeekABloom } from '../games/peekABloom/PeekABloom'
import { TwinBlooms } from '../games/twinBlooms/TwinBlooms'
import { ALL_GAMES, GAMES, type GameId, type GameProps, type GameSummary } from '../games/types'
import { BREAKS_PER_DAY, doneGames, GAMES_PER_BREAK, inProgress, pickable, updateBreak } from '../lib/breaks'
import { useSave } from '../lib/SaveContext'
import { iconArt } from '../pixel/icons'
import { Sprite } from '../pixel/Sprite'

// Each game owns the shape of its saved state; the break stores it opaquely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COMPONENTS: Record<GameId, (p: GameProps<any>) => ReactElement> = {
  fivePetals: FivePetals,
  leafHunt: LeafHunt,
  twinBlooms: TwinBlooms,
  peekABloom: PeekABloom,
}

type Phase =
  | { kind: 'menu' }
  | { kind: 'intro'; id: GameId }
  | { kind: 'play'; id: GameId }
  | { kind: 'result'; id: GameId; summary: GameSummary }

export function BreakView({ onEnded, onLeave }: { onEnded: (breakId: string) => void; onLeave: () => void }) {
  const { status, today, now, update } = useSave()
  const brk = status.kind === 'active' ? status.brk : null
  const [phase, setPhase] = useState<Phase>(() => {
    const current = brk && inProgress(brk)
    if (!current) return { kind: 'menu' }
    return brk.games[current]?.status === 'playing' ? { kind: 'play', id: current } : { kind: 'intro', id: current }
  })
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
    document.getElementById('screen')?.scrollTo({ top: 0 })
  }, [phase.kind])

  if (!brk) {
    return (
      <div className="screen-pad stack">
        <section className="card">
          <h2 ref={headingRef} tabIndex={-1}>
            No break open
          </h2>
          <p className="tight">Start one from your garden when it’s ready.</p>
        </section>
        <button type="button" className="btn block" onClick={onLeave}>
          BACK TO MY GARDEN
        </button>
      </div>
    )
  }

  const endBreak = () => {
    update((s) => updateBreak(s, today, brk.id, (b) => ({ ...b, endedAt: Math.max(now, Date.now()) })))
    onEnded(brk.id)
  }

  const choose = (id: GameId) => {
    update((s) => updateBreak(s, today, brk.id, (b) => (b.picks.includes(id) ? b : { ...b, picks: [...b.picks, id] })))
    setPhase({ kind: 'intro', id })
  }

  const left = GAMES_PER_BREAK - brk.picks.length
  const done = doneGames(brk)

  if (phase.kind === 'result') {
    const meta = GAMES[phase.id]
    return (
      <div className="screen-pad stack session">
        <section className="card pop-in result-card" style={{ ['--plot' as string]: `var(${meta.colorVar})` }}>
          <p className="eyebrow pixel">{meta.name}</p>
          <h2 ref={headingRef} tabIndex={-1}>
            {phase.summary.headline}
          </h2>
          {phase.summary.detail && <p className="tight">{phase.summary.detail}</p>}
          {phase.summary.perfect && (
            <p className="perfect-note tight">✦ Perfect game ({phase.summary.perfectNote}). Worth a fertiliser, once a day.</p>
          )}
          <p className="muted tight">Your {meta.plant.toLowerCase()} got a little water. 💧</p>
        </section>
        {left > 0 && (
          <button type="button" className="btn block" onClick={() => setPhase({ kind: 'menu' })}>
            ONE MORE GAME ({left} LEFT) ▶
          </button>
        )}
        <button type="button" className={`btn block${left > 0 ? ' ghost' : ''}`} onClick={endBreak}>
          END MY BREAK ✿
        </button>
      </div>
    )
  }

  if (phase.kind === 'menu') {
    const options = pickable(brk)
    return (
      <div className="screen-pad stack session">
        <section className="card pop-in">
          <p className="eyebrow pixel">
            BREAK {brk.index + 1} OF {BREAKS_PER_DAY}
          </p>
          <h2 ref={headingRef} tabIndex={-1}>
            {done.length === 0 ? 'Pick a game' : 'Pick one more?'}
          </h2>
          <p className="tight small muted">
            {done.length === 0
              ? `Choose any game. You can play ${GAMES_PER_BREAK} in this break.`
              : 'Or end your break here. Both are lovely.'}
          </p>
        </section>
        <div className="game-picker">
          {ALL_GAMES.map((id) => {
            const g = GAMES[id]
            const played = brk.picks.includes(id)
            const disabled = !options.includes(id)
            return (
              <button
                key={id}
                type="button"
                className={`pick-card${played ? ' played' : ''}`}
                style={{ ['--plot' as string]: `var(${g.colorVar})` }}
                disabled={disabled}
                onClick={() => choose(id)}
              >
                <span className="pick-name">{g.name}</span>
                <span className="pick-tag">
                  {g.tagline} <span className="muted">{g.minutes}</span>
                </span>
                <span className="pick-meta pixel">{played ? 'PLAYED ✓' : g.plant.toUpperCase()}</span>
              </button>
            )
          })}
        </div>
        {done.length > 0 && (
          <button type="button" className="btn ghost block" onClick={endBreak}>
            END MY BREAK ✿
          </button>
        )}
      </div>
    )
  }

  const meta = GAMES[phase.id]

  if (phase.kind === 'intro') {
    return (
      <div className="screen-pad stack session">
        <section className="card pop-in intro-card" style={{ ['--plot' as string]: `var(${meta.colorVar})` }}>
          <p className="eyebrow pixel">
            BREAK {brk.index + 1} · {meta.minutes.toUpperCase()}
          </p>
          <h2 ref={headingRef} tabIndex={-1}>
            {meta.name}
          </h2>
          <ul className="howto">
            {meta.howTo.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="muted tight small">
            <Sprite art={iconArt('star')} className="inline-icon" /> Perfect: {meta.perfect}
          </p>
          <p className="muted tight small">Waters your {meta.plant.toLowerCase()}. Once you press play, this game is locked in for this break.</p>
        </section>
        <button
          type="button"
          className="btn block"
          style={{ ['--btn-bg' as string]: `var(${meta.colorVar})` }}
          onClick={() => setPhase({ kind: 'play', id: phase.id })}
        >
          ▶ PLAY
        </button>
      </div>
    )
  }

  const id = phase.id
  const Game = COMPONENTS[id]
  return (
    <div className="session play" style={{ ['--plot' as string]: `var(${meta.colorVar})` }}>
      <h2 ref={headingRef} tabIndex={-1} className="visually-hidden">
        {meta.name}
      </h2>
      <Game
        key={`${today}:${brk.index}:${id}`}
        dateKey={today}
        round={brk.index}
        saved={brk.games[id]?.state}
        onSave={(state: unknown) =>
          update((s) =>
            updateBreak(s, today, brk.id, (b) =>
              b.games[id]?.status === 'done' ? b : { ...b, games: { ...b.games, [id]: { status: 'playing', state } } },
            ),
          )
        }
        onFinish={(summary: GameSummary) => {
          update((s) =>
            updateBreak(s, today, brk.id, (b) => ({
              ...b,
              games: { ...b.games, [id]: { ...b.games[id], status: 'done', summary } },
            })),
          )
          setPhase({ kind: 'result', id, summary })
        }}
      />
    </div>
  )
}
