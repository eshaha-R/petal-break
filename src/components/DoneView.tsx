import { useEffect, useRef } from 'react'
import { GAMES } from '../games/types'
import { allBreaks, BREAKS_PER_DAY, breakStatus, doneGames, fmtTime } from '../lib/breaks'
import { gardenStats, stageFor, stagesOf, thirstOn, TREE_THRESHOLDS, wiltLevel } from '../lib/growth'
import { pickN, rngFor } from '../lib/rng'
import { useSave } from '../lib/SaveContext'
import type { SaveData } from '../lib/storage'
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
  'Write down one thing you are looking forward to.',
  'Water a real plant, if you have one nearby.',
]

const REASONS: Record<string, string> = {
  spread: 'three well-spaced breaks today',
  perfect: 'a perfect game',
  rest: 'a phone-down rest',
}

/** The save as it was before this break, to show what grew. */
function withoutBreak(save: SaveData, id: string): SaveData {
  const days = Object.fromEntries(
    Object.entries(save.days).map(([k, d]) => [k, { ...d, breaks: d.breaks.filter((b) => b.id !== id) }]),
  )
  return { ...save, days }
}

export function DoneView({ breakId, onBack }: { breakId: string | null; onBack: () => void }) {
  const { save, today, now } = useSave()
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => ref.current?.focus(), [])

  const brk = allBreaks(save).find((b) => b.id === breakId) ?? allBreaks(save).at(-1)
  const stats = gardenStats(save)
  const stages = stagesOf(stats)
  const before = stagesOf(gardenStats(brk ? withoutBreak(save, brk.id) : save))
  const grew = (Object.keys(stages) as (keyof typeof stages)[]).filter((id) => stages[id] > before[id])
  const earned = brk
    ? Object.entries(save.fertiliserEarned).filter(([, e]) => e.at >= brk.startedAt).map(([, e]) => e.reason)
    : []
  const status = breakStatus(save, today, now)
  const nudges = pickN(NUDGES, 2, rngFor(`${today}#${brk?.index ?? 0}`, 'nudges'))
  const wilt = wiltLevel(thirstOn(save, today))

  return (
    <div className="done-view">
      <GardenScene stages={stages} treeStage={stageFor(stats.breaks, TREE_THRESHOLDS)} wilt={wilt} justGrew={grew} />
      <div className="screen-pad stack">
        <section className="card pop-in">
          <h2 ref={ref} tabIndex={-1}>
            {brk ? `That’s break ${brk.index + 1} of ${BREAKS_PER_DAY} ✿` : 'That’s your break ✿'}
          </h2>
          {brk && (
            <ul className="results">
              {doneGames(brk).map((id) => (
                <li key={id} style={{ ['--chip' as string]: `var(${GAMES[id].colorVar})` }}>
                  <span className="chip">{GAMES[id].name}</span>
                  <span>{brk.games[id]?.summary?.headline ?? '—'}</span>
                </li>
              ))}
            </ul>
          )}
          {grew.length > 0 && <p className="tight">{listJoin(grew.map((id) => GAMES[id].plant))} grew a stage. ✦</p>}
          {earned.map((r) => (
            <p key={r} className="perfect-note tight">
              🌱 +1 fertiliser for {REASONS[r]}!
            </p>
          ))}
        </section>
        <section className="card nudge">
          <h3>Now go do something</h3>
          <ul>
            {nudges.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="muted tight small">
            {status.kind === 'resting'
              ? 'That was your last break today. See you tomorrow.'
              : status.kind === 'waiting'
                ? `Your next break opens at ${fmtTime(status.until)}. You can close the app.`
                : 'Your next break is whenever you need it. You can close the app.'}
          </p>
        </section>
        <button type="button" className="btn ghost block" onClick={onBack}>
          BACK TO MY GARDEN
        </button>
      </div>
    </div>
  )
}

function listJoin(items: string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}
