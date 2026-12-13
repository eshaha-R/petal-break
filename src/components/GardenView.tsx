import { useState } from 'react'
import { GAMES, type GameId } from '../games/types'
import { BREAKS_PER_DAY, fmtTime, gapFor, GAMES_PER_BREAK, getDay, startBreak } from '../lib/breaks'
import {
  fertiliserBalance,
  gardenStats,
  MAX_STAGE,
  REST_MINUTES,
  STAGE_NAMES,
  stageFor,
  stagesOf,
  thirstOn,
  toNextStage,
  TREE_THRESHOLDS,
  wiltLevel,
  FERTILISER_BOOST,
} from '../lib/growth'
import { newId } from '../lib/storage'
import { useSave } from '../lib/SaveContext'
import { iconArt } from '../pixel/icons'
import { Sprite } from '../pixel/Sprite'
import { GardenScene } from './GardenScene'
import { ScreenTimeCard } from './ScreenTimeCard'
import { WeekStrip } from './WeekView'

const sprout = iconArt('leaf')

export function GardenView({ onBreak, onRest }: { onBreak: () => void; onRest: () => void }) {
  const { save, today, now, status, update } = useSave()
  const [selected, setSelected] = useState<GameId | null>(null)
  const stats = gardenStats(save)
  const stages = stagesOf(stats)
  const wilt = wiltLevel(thirstOn(save, today))
  const fert = fertiliserBalance(save)
  const day = getDay(save, today)

  const begin = () => {
    update((s) => startBreak(s, today, Math.max(now, Date.now())))
    onBreak()
  }

  return (
    <div className="garden-view">
      <GardenScene
        stages={stages}
        treeStage={stageFor(stats.breaks, TREE_THRESHOLDS)}
        wilt={wilt}
        onSelect={(id) => setSelected((s) => (s === id ? null : id))}
        selected={selected}
      />

      <div className="screen-pad stack">
        {selected ? (
          <PlotCard id={selected} onClose={() => setSelected(null)} />
        ) : (
          <>
            {status.kind === 'active' && (
              <section className="card pop-in" aria-labelledby="break-title">
                <h2 id="break-title">Your break is open</h2>
                <p className="tight">Pick up where you left off.</p>
                <button type="button" className="btn block" onClick={onBreak}>
                  ▶ CONTINUE MY BREAK
                </button>
              </section>
            )}
            {status.kind === 'ready' && (
              <section className="card pop-in" aria-labelledby="break-title">
                <h2 id="break-title">
                  {status.index === 0 ? 'Fancy a break?' : `Break ${status.index + 1} of ${BREAKS_PER_DAY} is ready`}
                </h2>
                <p className="tight">
                  Pick up to {GAMES_PER_BREAK} games, about five minutes. Then back to your day.
                </p>
                <button type="button" className="btn block" onClick={begin}>
                  ▶ TAKE A BREAK
                </button>
              </section>
            )}
            {status.kind === 'waiting' && (
              <section className="card pop-in" aria-labelledby="break-title">
                <h2 id="break-title">Next break at {fmtTime(status.until)}</h2>
                <p className="tight">
                  Breaks are spaced {gapFor(save.settings, today)} minutes apart so they last the whole day. Go and do
                  something lovely in between.
                </p>
                <WeekStrip />
              </section>
            )}
            {status.kind === 'resting' && (
              <section className="card pop-in" aria-labelledby="break-title">
                <h2 id="break-title">Garden’s resting ✿</h2>
                <p className="tight">All three breaks taken today. Nothing more to play until tomorrow.</p>
                <WeekStrip />
              </section>
            )}

            {wilt > 0 && (
              <section className="card thirsty-card" aria-live="polite">
                <h3>{['', 'A little thirsty', 'Your garden is drooping', 'Your garden misses you'][wilt]} 💧</h3>
                <p className="tight small">
                  Plants wilt slowly on days without a break, and faster on heavy feed days. They never die, and every
                  break perks them up again.
                </p>
              </section>
            )}

            <section className="card fert-card">
              <h3>
                <Sprite art={sprout} className="inline-icon" /> Fertiliser · {fert}
              </h3>
              <p className="tight small">
                {fert > 0
                  ? `Tap a bed to feed it: +${FERTILISER_BOOST} growth.`
                  : 'Earn it with a perfect game, three well-spaced breaks in a day, or a phone-down rest.'}
              </p>
              <button type="button" className="btn ghost block" onClick={onRest}>
                {day.restDone ? `🌙 REST AGAIN · ${REST_MINUTES} MIN` : `🌙 PHONE-DOWN REST · ${REST_MINUTES} MIN`}
              </button>
            </section>

            <ScreenTimeCard />
          </>
        )}
      </div>
    </div>
  )
}

function PlotCard({ id, onClose }: { id: GameId; onClose: () => void }) {
  const { save, today, update } = useSave()
  const g = GAMES[id]
  const stats = gardenStats(save)
  const growth = stats.growth[id]
  const stage = stageFor(growth)
  const next = toNextStage(growth)
  const fert = fertiliserBalance(save)
  const feed = () =>
    update((s) =>
      fertiliserBalance(s) > 0
        ? { ...s, fertiliserUsed: [...s.fertiliserUsed, { id: newId(), at: Date.now(), date: today, game: id }] }
        : s,
    )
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
        Played {stats.plays[id]} {stats.plays[id] === 1 ? 'time' : 'times'}.{' '}
        {next === null ? 'Fully grown. It stays this size forever.' : `${next} more growth to the next stage.`}
      </p>
      {next !== null && fert > 0 && (
        <button type="button" className="btn block" style={{ ['--btn-bg' as string]: `var(${g.colorVar})` }} onClick={feed}>
          🌱 FEED IT (+{FERTILISER_BOOST}) · {fert} LEFT
        </button>
      )}
      <button type="button" className="btn ghost block" onClick={onClose}>
        BACK
      </button>
    </section>
  )
}
