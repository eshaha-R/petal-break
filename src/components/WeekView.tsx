import { ALL_GAMES, GAMES } from '../games/types'
import { fromDateKey, weekKeys } from '../lib/date'
import { gardenStats, STAGE_NAMES, stageFor } from '../lib/growth'
import { useSave } from '../lib/SaveContext'
import { iconArt } from '../pixel/icons'
import { Sprite } from '../pixel/Sprite'

const flower = iconArt('flower')
const leaf = iconArt('leaf')

export function WeekView() {
  const { save } = useSave()
  const stats = gardenStats(save)

  return (
    <div className="screen-pad stack">
      <section className="card">
        <h2>This week</h2>
        <WeekStrip />
        <p className="muted tight small">
          No streaks here. A missed day costs nothing, and your plants never wilt.
        </p>
      </section>

      <section className="card">
        <h2>Your garden</h2>
        <p className="tight">
          {stats.sessions === 0
            ? 'No breaks taken yet. Your first one plants the seeds.'
            : `${stats.sessions} ${stats.sessions === 1 ? 'break' : 'breaks'} taken so far.`}
        </p>
        <ul className="plant-stats">
          {ALL_GAMES.map((id) => (
            <li key={id} style={{ ['--chip' as string]: `var(${GAMES[id].colorVar})` }}>
              <span className="chip">{GAMES[id].plant}</span>
              <span>
                {STAGE_NAMES[stageFor(stats.plays[id])]} · {stats.plays[id]} plays
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

export function WeekStrip() {
  const { save, today } = useSave()
  const week = weekKeys(today)
  return (
    <ol className="week">
      {week.map((key) => {
        const day = save.days[key]
        const played = day ? ALL_GAMES.filter((id) => day.games[id]?.status === 'done').length : 0
        const label = fromDateKey(key).toLocaleDateString(undefined, { weekday: 'short' })
        const state = day?.sessionDone ? 'bloom' : played > 0 ? 'sprout' : 'empty'
        const desc = state === 'bloom' ? 'break taken' : state === 'sprout' ? `${played} of 3 games` : 'no break'
        return (
          <li key={key} className={`${state}${key === today ? ' today' : ''}`} aria-label={`${label}: ${desc}`}>
            <span className="dow pixel" aria-hidden="true">
              {label.slice(0, 2).toUpperCase()}
            </span>
            <span className="stamp" aria-hidden="true">
              {state === 'bloom' && <Sprite art={flower} />}
              {state === 'sprout' && <Sprite art={leaf} />}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
