import { useState } from 'react'
import { addDays } from '../lib/date'
import { changeGap, GAP_OPTIONS, gapFor } from '../lib/breaks'
import { useSave } from '../lib/SaveContext'
import { exportCode, importCode } from '../lib/sync'

export function MoreView() {
  return (
    <div className="screen-pad stack">
      <SyncCard />
      <GapCard />
      <DataCard />
      <section className="card">
        <h2>A break that ends</h2>
        <p className="tight">
          Feeds are built to never run out. Petal Break is the opposite: a few small puzzles spread over the day, each
          with a clear stop. No ads, no notifications, no infinite content.
        </p>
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

function ago(ts?: number): string {
  if (!ts) return ''
  const s = Math.round((Date.now() - ts) / 1000)
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  return m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`
}

function SyncCard() {
  const { cloud } = useSave()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true)
    setMsg('')
    try {
      await fn()
      setMsg(ok)
    } catch (e) {
      const text = (e as Error).message || ''
      setMsg(/fetch|network/i.test(text) ? 'Could not reach the sync server. Check your connection and try again.' : text || 'Something went wrong. Try again in a minute.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card" aria-labelledby="sync-title">
      <h2 id="sync-title">Phone + computer</h2>
      {!cloud.enabled && (
        <p className="tight small">
          Sign-in sync is not switched on for this copy of the app yet, so your garden lives on this device. You can
          still move it with a transfer code below.
        </p>
      )}

      {cloud.enabled && cloud.user && (
        <>
          <p className="tight">
            Signed in as <strong>{cloud.user.email}</strong>.
          </p>
          <p className="tight small muted" aria-live="polite">
            {cloud.state === 'syncing' && 'Syncing…'}
            {cloud.state === 'synced' && `Synced ${ago(cloud.lastSync)}. Changes sync automatically.`}
            {cloud.state === 'error' && `Not synced: ${cloud.error ?? 'unknown error'}`}
          </p>
          <div className="row">
            <button type="button" className="btn" onClick={cloud.syncNow}>
              SYNC NOW
            </button>
            <button type="button" className="btn ghost" onClick={() => void cloud.signOut()}>
              SIGN OUT
            </button>
          </div>
        </>
      )}

      {cloud.enabled && !cloud.user && (
        <form
          className="stack-sm"
          onSubmit={(e) => {
            e.preventDefault()
            if (mode === 'in') void run(() => cloud.signIn(email.trim(), password), 'Signed in. Syncing your garden…')
            else
              void run(async () => {
                const mustConfirm = await cloud.signUp(email.trim(), password)
                if (mustConfirm) throw new Error('Account made! Tap the link in the email we sent, then sign in here.')
              }, 'Account made and signed in. Syncing your garden…')
          }}
        >
          <p className="tight small">
            Sign in to keep one garden on your phone and computer. Your garden on this device is kept and merged in.
          </p>
          <div className="chips" role="tablist" aria-label="Account">
            <button type="button" role="tab" aria-selected={mode === 'in'} className={`chip-btn${mode === 'in' ? ' on' : ''}`} onClick={() => setMode('in')}>
              Sign in
            </button>
            <button type="button" role="tab" aria-selected={mode === 'up'} className={`chip-btn${mode === 'up' ? ' on' : ''}`} onClick={() => setMode('up')}>
              New account
            </button>
          </div>
          <label className="field">
            <span>Email</span>
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span>Password {mode === 'up' && <small className="muted">(8+ characters)</small>}</span>
            <input
              type="password"
              autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
              minLength={mode === 'up' ? 8 : undefined}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button type="submit" className="btn block" disabled={busy}>
            {busy ? '…' : mode === 'in' ? 'SIGN IN' : 'CREATE ACCOUNT'}
          </button>
        </form>
      )}
      {msg && (
        <p className="tight small" aria-live="polite">
          {msg}
        </p>
      )}

      <TransferBox />
    </section>
  )
}

function TransferBox() {
  const { save, mergeIn } = useSave()
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const code = exportCode(save)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setMsg('Code copied. Paste it into Petal Break on your other device.')
    } catch {
      setMsg('Could not copy automatically. Select the code and copy it by hand.')
    }
  }

  const apply = () => {
    try {
      mergeIn(importCode(text))
      setText('')
      setMsg('Merged! Both gardens are now combined on this device.')
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  return (
    <details className="transfer">
      <summary>Move my garden with a code (no account)</summary>
      <p className="tight small">
        Copy this code on one device and paste it on the other. The two gardens are merged, so nothing is lost. Only
        three breaks a day count, even across devices.
      </p>
      <textarea className="code-box" readOnly value={code} rows={3} aria-label="Your transfer code" onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="btn ghost block" onClick={copy}>
        COPY MY CODE
      </button>
      <textarea
        className="code-box"
        value={text}
        rows={3}
        placeholder="Paste a code from your other device"
        aria-label="Paste a transfer code"
        onChange={(e) => setText(e.target.value)}
      />
      <button type="button" className="btn block" disabled={!text.trim()} onClick={apply}>
        MERGE INTO THIS DEVICE
      </button>
      {msg && (
        <p className="tight small" aria-live="polite">
          {msg}
        </p>
      )}
    </details>
  )
}

function GapCard() {
  const { save, today, update } = useSave()
  const current = gapFor(save.settings, today)
  const pending = save.settings.pendingGap
  return (
    <section className="card" aria-labelledby="gap-title">
      <h2 id="gap-title">Space between breaks</h2>
      <p className="tight small">
        The wait after a break before the next one opens. Spreading them out is the whole point: three little pauses
        across your day instead of one long scroll.
      </p>
      <div className="chips" role="radiogroup" aria-label="Minutes between breaks">
        {GAP_OPTIONS.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={current === m}
            className={`chip-btn${current === m ? ' on' : ''}${pending?.minutes === m ? ' pending' : ''}`}
            onClick={() => update((s) => ({ ...s, settings: changeGap(s.settings, m, today, addDays(today, 1)) }))}
          >
            {m === 0 ? 'Off' : m < 60 ? `${m} min` : `${m / 60} h`.replace('1.5 h', '1½ h')}
          </button>
        ))}
      </div>
      <p className="tight small muted">
        {pending && pending.from > today
          ? `Shorter gap of ${pending.minutes || 'no'} ${pending.minutes ? 'min' : 'wait'} starts tomorrow. Longer gaps apply straight away.`
          : 'Longer gaps apply straight away; shorter ones from tomorrow, so it cannot be used to skip a wait.'}
      </p>
    </section>
  )
}

function DataCard() {
  const { reset, cloud } = useSave()
  const [confirming, setConfirming] = useState(false)
  return (
    <section className="card">
      <h3>Your data</h3>
      <p className="tight small">
        Your garden is saved on this device{cloud.user ? ' and in your account' : ''}. No ads, no tracking.
        {cloud.user ? ' To start over completely, sign out first, otherwise the cloud copy comes back.' : ''}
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
  )
}
