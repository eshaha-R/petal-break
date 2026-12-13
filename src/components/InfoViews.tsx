import { useState } from 'react'
import { ALL_GAMES, GAMES } from '../games/types'
import { useSave } from '../lib/SaveContext'

export function HowToView() {
  return (
    <div className="screen-pad stack">
      <section className="card">
        <h2>How it works</h2>
        <ul className="howto">
          <li>Open Petal Break when you would usually open a feed.</li>
          <li>Each day you get one short break: three little games, about five minutes in all.</li>
          <li>Every game ends. When the third one is done, so are you.</li>
          <li>Each game waters its own plant. Tap a bed in the garden to see how it is growing.</li>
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
          </ul>
        </section>
      ))}
    </div>
  )
}

export function AboutView() {
  const { reset } = useSave()
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="screen-pad stack">
      <section className="card">
        <h2>A break that ends</h2>
        <p className="tight">
          Feeds are built to never run out. Petal Break is the opposite: a small, finite set of puzzles each day,
          then a clear stop. No ads, no notifications, no infinite content, no streak guilt.
        </p>
      </section>
      <section className="card">
        <h3>Your data</h3>
        <p className="tight">
          Everything stays on this device in local storage. There are no accounts, no tracking and no server.
          Puzzles are generated from today’s date, so everyone gets the same ones.
        </p>
        {confirming ? (
          <div className="row">
            <button type="button" className="btn" style={{ ['--btn-bg' as string]: 'var(--pink)' }} onClick={() => { reset(); setConfirming(false) }}>
              YES, CLEAR
            </button>
            <button type="button" className="btn ghost" onClick={() => setConfirming(false)}>
              KEEP IT
            </button>
          </div>
        ) : (
          <button type="button" className="btn ghost block" onClick={() => setConfirming(true)}>
            CLEAR MY GARDEN
          </button>
        )}
      </section>
      <section className="card">
        <h3>Credits</h3>
        <p className="tight small">
          All pixel art is drawn in code. Fonts: Press Start 2P and Nunito (SIL Open Font License). Guess-checking
          word list from the <code>word-list</code> package (MIT).
        </p>
      </section>
    </div>
  )
}
