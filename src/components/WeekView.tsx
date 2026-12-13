import { ALL_GAMES, GAMES } from '../games/types'
import { doneGames, getDay } from '../lib/breaks'
import { fromDateKey, weekKeys } from '../lib/date'
import { fertiliserBalance, gardenStats, STAGE_NAMES, stageFor, thirstOn, WILT_NAMES, wiltLevel } from '../lib/growth'
import { useSave } from '../lib/SaveContext'
import { iconArt } from '../pixel/icons'
import { Sprite } from '../pixel/Sprite'
import { bucketLabel } from '../lib/screenTime'

const flower = iconArt('flower')
const leaf = iconArt('leaf')

export function WeekView() {
  const { save, today } = useSave()
  const stats = gardenStats(save)
  const wilt = wiltLevel(thirstOn(save, today))
  const week = weekKeys(today)

  return (
    <div className="screen-pad stack">
      <section className="card">
        <h2>This week</h2>
        <WeekStrip />
        <ul className="week-detail">
          {week
            .filter((k) => k <= today)
            .map((k) => {
              const d = getDay(save, k)
              const n = d.breaks.filter((b) => doneGames(b).length > 0).length
              return (
                <li key={k}>
                  <span className="pixel">{fromDateKey(k).toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()}</span>
                  <span>
                    {n} {n === 1 ? 'break' : 'breaks'} · feeds {bucketLabel(d.screenMinutes)}
                  </span>
                </li>
              )
            })}
        </ul>
      </section>

      <section className="card">
        <h2>Your garden</h2>
        <p className="tight">
          {stats.breaks === 0
            ? 'No breaks taken yet. Your first one plants the seeds.'
            : `${stats.breaks} ${stats.breaks === 1 ? 'break' : 'breaks'} taken so far. Mood: ${WILT_NAMES[wilt].toLowerCase()}.`}
        </p>
        <ul className="plant-stats">
          {ALL_GAMES.map((id) => (
            <li key={id} style={{ ['--chip' as string]: `var(${GAMES[id].colorVar})` }}>
              <span className="chip">{GAMES[id].plant}</span>
              <span>
                {STAGE_NAMES[stageFor(stats.growth[id])]} · {stats.plays[id]} plays
              </span>
            </li>
          ))}
        </ul>
        <p className="muted tight small">Fertiliser in the shed: {fertiliserBalance(save)}.</p>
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
        const n = getDay(save, key).breaks.filter((b) => doneGames(b).length > 0).length
        const label = fromDateKey(key).toLocaleDateString(undefined, { weekday: 'short' })
        const state = n >= 3 ? 'bloom' : n > 0 ? 'sprout' : 'empty'
        return (
          <li key={key} className={`${state}${key === today ? ' today' : ''}`} aria-label={`${label}: ${n} of 3 breaks`}>
            <span className="dow pixel" aria-hidden="true">
              {label.slice(0, 2).toUpperCase()}
            </span>
            <span className="stamp" aria-hidden="true">
              {state === 'bloom' && <Sprite art={flower} />}
              {state === 'sprout' && <Sprite art={leaf} />}
            </span>
            <span className="pips" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <i key={i} className={i < n ? 'on' : ''} />
              ))}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
