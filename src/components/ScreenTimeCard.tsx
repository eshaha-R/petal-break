import { getDay } from '../lib/breaks'
import { screenTimeThirst } from '../lib/growth'
import { useSave } from '../lib/SaveContext'
import { SCREEN_BUCKETS } from '../lib/screenTime'

function effectText(minutes: number): string {
  const t = screenTimeThirst(minutes)
  if (t < 0) return 'A light day. Your garden feels it and perks up a little. ✿'
  if (t === 0) return 'Logged. No effect on your garden.'
  if (t === 1) return 'Logged. Your garden gets a little thirstier today.'
  return 'Logged. That is a lot of feed time, so your garden gets noticeably thirstier today.'
}

/**
 * The honest version of screen-time linking. Browsers cannot read iOS Screen Time or
 * Android usage stats, so for now you tell the garden yourself. Automatic sources
 * (a native app, or an automation opening ?screentime=N) feed the same rule.
 */
export function ScreenTimeCard() {
  const { save, today, update } = useSave()
  const day = getDay(save, today)
  const logged = day.screenMinutes

  const log = (minutes: number) =>
    update((s) => {
      const d = getDay(s, today)
      return { ...s, days: { ...s.days, [today]: { ...d, screenMinutes: minutes, screenSource: 'manual' } } }
    })

  return (
    <section className="card screen-card" aria-labelledby="st-title">
      <h3 id="st-title">📱 Feed check-in</h3>
      <p className="tight small">
        Roughly how long on Instagram, YouTube and other feeds today? Check your phone’s Screen Time or Digital
        Wellbeing and be honest. It only affects your garden.
      </p>
      <div className="chips" role="radiogroup" aria-label="Feed time today">
        {SCREEN_BUCKETS.map((b) => (
          <button
            key={b.minutes}
            type="button"
            role="radio"
            aria-checked={logged === b.minutes}
            className={`chip-btn${logged === b.minutes ? ' on' : ''}`}
            onClick={() => log(b.minutes)}
          >
            {b.label}
          </button>
        ))}
      </div>
      {logged !== undefined && (
        <p className="tight small muted" aria-live="polite">
          {day.screenSource === 'link' ? 'Reported automatically. ' : ''}
          {effectText(logged)}
        </p>
      )}
    </section>
  )
}
