import { useEffect, useRef } from 'react'
import { ALL_GAMES, GAMES, type GameId } from '../games/types'
import { gardenStats, stageFor, TREE_THRESHOLDS } from '../lib/growth'
import { pickN, rngFor } from '../lib/rng'
import { useSave } from '../lib/SaveContext'
import { GardenScene } from './GardenScene'

const NUDGES = [
  'Drink a glass of water.',
  'Roll your shoulders and stretch for thirty seconds.',
  'Look out of a window at something far away.',
  'Send a kind message to someone you like.',
  'Step outside and find one green thing.',
  'Tidy one small thing near you.',
  'Take five slow breaths, in through your nose.',
  'Stand up and walk to the next room and back.',
  'Put on one song you love and just listen.',
]

export function DoneView({ onBack }: { onBack: () => void }) {
  const { save, today, day } = useSave()
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => ref.current?.focus(), [])

  const stats = gardenStats(save)
  const before = gardenStats(save, dayBefore(today))
  const stages = Object.fromEntries(ALL_GAMES.map((id) => [id, stageFor(stats.plays[id])])) as Record<GameId, number>
  const grew = ALL_GAMES.filter((id) => stageFor(stats.plays[id]) > stageFor(before.plays[id]))
  const nudges = pickN(NUDGES, 2, rngFor(today, 'nudges'))

  return (
    <div className="done-view">
      <GardenScene stages={stages} treeStage={stageFor(stats.sessions, TREE_THRESHOLDS)} justGrew={grew} />
      <div className="screen-pad stack">
        <section className="card pop-in">
          <h2 ref={ref} tabIndex={-1}>
            That’s your break ✿
          </h2>
          <ul className="results">
            {day.order.map((id) => (
              <li key={id} style={{ ['--chip' as string]: `var(${GAMES[id].colorVar})` }}>
                <span className="chip">{GAMES[id].name}</span>
                <span>{day.games[id]?.summary?.headline ?? '—'}</span>
              </li>
            ))}
          </ul>
          {grew.length > 0 && (
            <p className="tight">
              {listJoin(grew.map((id) => GAMES[id].plant))} grew a stage today.
            </p>
          )}
        </section>
        <section className="card nudge">
          <h3>Now go do something</h3>
          <ul>
            {nudges.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="muted tight small">There’s nothing more to play today. You can close the app.</p>
        </section>
        <button type="button" className="btn ghost block" onClick={onBack}>
          BACK TO MY GARDEN
        </button>
      </div>
    </div>
  )
}

function dayBefore(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  const prev = new Date(y, m - 1, d - 1)
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}-${String(prev.getDate()).padStart(2, '0')}`
}

function listJoin(items: string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}
