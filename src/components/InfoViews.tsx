import { ALL_GAMES, GAMES } from '../games/types'
import { BREAKS_PER_DAY, GAMES_PER_BREAK } from '../lib/breaks'
import { REST_MINUTES, SPREAD_MINUTES } from '../lib/growth'

export function HowToView() {
  return (
    <div className="screen-pad stack">
      <section className="card">
        <h2>How it works</h2>
        <ul className="howto">
          <li>Open Petal Break when you would usually open a feed.</li>
          <li>
            You get {BREAKS_PER_DAY} breaks a day, whenever you like. In each one, pick up to {GAMES_PER_BREAK} games
            (about five minutes).
          </li>
          <li>Every break ends. When it does, so are you: go and do something else.</li>
          <li>Breaks are spaced out (an hour by default, change it under MORE) so they last the whole day.</li>
          <li>Each game waters its own plant. Every break has fresh puzzles.</li>
        </ul>
      </section>
      <section className="card">
        <h3>Wilting, gently</h3>
        <ul className="howto">
          <li>A day without a break makes the garden a bit thirsty. After a couple of days it droops, then fades.</li>
          <li>Heavy feed days (logged in the check-in) make it thirstier; light days perk it up.</li>
          <li>Plants never die and never shrink. Every break you take brings them back.</li>
        </ul>
      </section>
      <section className="card">
        <h3>🌱 Fertiliser</h3>
        <ul className="howto">
          <li>A perfect game (the first one each day).</li>
          <li>All three breaks in a day, each at least {SPREAD_MINUTES / 60} hours apart.</li>
          <li>A {REST_MINUTES}-minute phone-down rest: screen on, face up, untouched.</li>
          <li>Tap a bed in the garden to feed it. Each fertiliser is worth two plays of growth.</li>
        </ul>
      </section>
      {ALL_GAMES.map((id) => (
        <section key={id} className="card" style={{ ['--plot' as string]: `var(${GAMES[id].colorVar})` }}>
          <h3 className="tinted">
            {GAMES[id].name} · {GAMES[id].plant}
          </h3>
          <ul className="howto">
            {GAMES[id].howTo.map((l) => (
              <li key={l}>{l}</li>
            ))}
            <li>Perfect: {GAMES[id].perfect}</li>
          </ul>
        </section>
      ))}
    </div>
  )
}
