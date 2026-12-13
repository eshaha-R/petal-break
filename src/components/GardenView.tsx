import { useState } from 'react'
import { GAMES, type GameId } from '../games/types'
import { gardenStats, MAX_STAGE, STAGE_NAMES, stageFor, toNextStage, TREE_THRESHOLDS } from '../lib/growth'
import { doneCount } from '../lib/session'
import { useSave } from '../lib/SaveContext'
import { GardenScene } from './GardenScene'
import { WeekStrip } from './WeekView'

export function GardenView({ onStart }: { onStart: () => void }) {
  const { save, day } = useSave()
  const [selected, setSelected] = useState<GameId | null>(null)
  const stats = gardenStats(save)
  const stages = Object.fromEntries(
    Object.entries(stats.plays).map(([id, n]) => [id, stageFor(n)]),
  ) as Record<GameId, number>
  const done = doneCount(day)
  const finished = Boolean(day.sessionDone)

  return (
    <div className="garden-view">
      <GardenScene
        stages={stages}
        treeStage={stageFor(stats.sessions, TREE_THRESHOLDS)}
        onSelect={(id) => setSelected((s) => (s === id ? null : id))}
        selected={selected}
      />

      <div className="screen-pad stack">
        {selected ? (
          <PlotCard id={selected} plays={stats.plays[selected]} onClose={() => setSelected(null)} />
        ) : finished ? (
          <section className="card pop-in" aria-labelledby="rest-title">
            <h2 id="rest-title">Garden’s resting ✿</h2>
            <p className="tight">
              You took today’s break. Nothing more to play until tomorrow, so go and enjoy the rest of your
              day.
            </p>
            <WeekStrip />
          </section>
        ) : (
          <section className="card pop-in" aria-labelledby="today-title">
            <h2 id="today-title">Today’s break</h2>
            <ol className="today-list">
              {day.order.map((id, i) => {
                const g = GAMES[id]
                const isDone = day.games[id]?.status === 'done'
                return (
                  <li key={id} style={{ ['--chip' as string]: `var(${g.colorVar})` }} className={isDone ? 'done' : ''}>
                    <span className="num pixel">{i + 1}</span>
                    <span className="name">{g.name}</span>
                    <span className="mins muted">{isDone ? 'done ✓' : g.minutes}</span>
                  </li>
                )
              })}
            </ol>
            <button type="button" className="btn block" onClick={onStart}>
              {done === 0 ? '▶ START  ·  ~5 MIN' : `▶ CONTINUE  ·  ${done}/3`}
            </button>
          </section>
        )}
      </div>
    </div>
  )
}

function PlotCard({ id, plays, onClose }: { id: GameId; plays: number; onClose: () => void }) {
  const g = GAMES[id]
  const stage = stageFor(plays)
  const next = toNextStage(plays)
  return (
    <section className="card pop-in plot-card" style={{ ['--plot' as string]: `var(${g.colorVar})` }} aria-live="polite">
      <h2>
        {g.plant} · {STAGE_NAMES[stage]}
      </h2>
      <p className="tight">
        Grown by <strong>{g.name}</strong>. {g.tagline}
      </p>
      <div className="growth-bar" role="img" aria-label={`Stage ${stage} of ${MAX_STAGE}`}>
        {Array.from({ length: MAX_STAGE }, (_, i) => (
          <span key={i} className={i < stage ? 'on' : ''} />
        ))}
      </div>
      <p className="muted tight small">
        Played {plays} {plays === 1 ? 'time' : 'times'}.{' '}
        {next === null ? 'Fully grown. It stays in bloom.' : `${next} more ${next === 1 ? 'play' : 'plays'} to the next stage.`}
      </p>
      <button type="button" className="btn ghost block" onClick={onClose}>
        BACK
      </button>
    </section>
  )
}
