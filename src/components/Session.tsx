import { useEffect, useRef, useState, type ReactElement } from 'react'
import { FivePetals } from '../games/fivePetals/FivePetals'
import { LeafHunt } from '../games/leafHunt/LeafHunt'
import { TwinBlooms } from '../games/twinBlooms/TwinBlooms'
import { GAMES, type GameId, type GameProps, type GameSummary } from '../games/types'
import { nextGame } from '../lib/session'
import { useSave } from '../lib/SaveContext'

// Each game owns the shape of its saved state; the session stores it opaquely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COMPONENTS: Record<GameId, (p: GameProps<any>) => ReactElement> = {
  fivePetals: FivePetals,
  leafHunt: LeafHunt,
  twinBlooms: TwinBlooms,
}

type Phase = { kind: 'intro' } | { kind: 'play' } | { kind: 'result'; id: GameId; summary: GameSummary }

export function Session({ onComplete }: { onComplete: () => void }) {
  const { day, today, updateDay } = useSave()
  const current = nextGame(day)
  const [phase, setPhase] = useState<Phase>(() =>
    current && day.games[current]?.status === 'playing' ? { kind: 'play' } : { kind: 'intro' },
  )
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
    document.getElementById('screen')?.scrollTo({ top: 0 })
  }, [phase.kind])

  const finishSession = () => {
    updateDay((d) => ({ ...d, sessionDone: true, finishedAt: Date.now() }))
    onComplete()
  }

  if (phase.kind === 'result') {
    const meta = GAMES[phase.id]
    const upNext = current ? GAMES[current] : null
    return (
      <div className="screen-pad stack session">
        <section className="card pop-in result-card" style={{ ['--plot' as string]: `var(${meta.colorVar})` }}>
          <p className="eyebrow pixel">{meta.name}</p>
          <h2 ref={headingRef} tabIndex={-1}>
            {phase.summary.headline}
          </h2>
          {phase.summary.detail && <p className="tight">{phase.summary.detail}</p>}
          <p className="muted tight">Your {meta.plant.toLowerCase()} got a little water. 💧</p>
        </section>
        {upNext ? (
          <button type="button" className="btn block" onClick={() => setPhase({ kind: 'intro' })}>
            NEXT: {upNext.name.toUpperCase()} ▶
          </button>
        ) : (
          <button type="button" className="btn block" onClick={finishSession}>
            FINISH MY BREAK ✿
          </button>
        )}
      </div>
    )
  }

  if (!current) {
    // All games done but the session was not closed (e.g. tab closed on the result card).
    return (
      <div className="screen-pad stack">
        <section className="card">
          <h2 ref={headingRef} tabIndex={-1}>
            All three done
          </h2>
          <p className="tight">Nice. Let’s close today’s break.</p>
        </section>
        <button type="button" className="btn block" onClick={finishSession}>
          FINISH MY BREAK ✿
        </button>
      </div>
    )
  }

  const meta = GAMES[current]
  const index = day.order.indexOf(current) + 1

  if (phase.kind === 'intro') {
    return (
      <div className="screen-pad stack session">
        <section className="card pop-in intro-card" style={{ ['--plot' as string]: `var(${meta.colorVar})` }}>
          <p className="eyebrow pixel">
            GAME {index} OF {day.order.length} · {meta.minutes.toUpperCase()}
          </p>
          <h2 ref={headingRef} tabIndex={-1}>
            {meta.name}
          </h2>
          <ul className="howto">
            {meta.howTo.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="muted tight small">Waters your {meta.plant.toLowerCase()}.</p>
        </section>
        <button type="button" className="btn block" style={{ ['--btn-bg' as string]: `var(${meta.colorVar})` }} onClick={() => setPhase({ kind: 'play' })}>
          ▶ PLAY
        </button>
      </div>
    )
  }

  const Game = COMPONENTS[current]
  return (
    <div className="session play" style={{ ['--plot' as string]: `var(${meta.colorVar})` }}>
      <h2 ref={headingRef} tabIndex={-1} className="visually-hidden">
        {meta.name}
      </h2>
      <Game
        key={`${today}:${current}`}
        dateKey={today}
        saved={day.games[current]?.state}
        onSave={(state: unknown) =>
          updateDay((d) => ({ ...d, games: { ...d.games, [current]: { status: 'playing', state } } }))
        }
        onFinish={(summary: GameSummary) => {
          updateDay((d) => ({
            ...d,
            games: { ...d.games, [current]: { ...d.games[current], status: 'done', summary } },
          }))
          setPhase({ kind: 'result', id: current, summary })
        }}
      />
    </div>
  )
}
