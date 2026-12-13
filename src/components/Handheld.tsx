import type { ReactNode } from 'react'
import { iconArt } from '../pixel/icons'
import { Sprite } from '../pixel/Sprite'
import type { PixelArt } from '../pixel/canvas'

export type NavView = 'garden' | 'week' | 'how' | 'about'

interface HandheldProps {
  title: string
  hearts?: { filled: number; total: number }
  active?: NavView | null
  onNavigate: (view: NavView) => void
  children: ReactNode
}

const heart = iconArt('heart')
const emptyHeart: PixelArt = { ...heart, palette: { ...heart.palette, r: '#e9dde6', R: '#cbbccc', w: '#f8f1f6' } }
const flower = iconArt('flower')

export function Handheld({ title, hearts, active, onNavigate, children }: HandheldProps) {
  return (
    <div className="stage">
      <div className="device">
        <div className="device-top" aria-hidden="true">
          <div className="cartridge">
            <Sprite art={flower} style={{ width: 18, height: 18 }} />
            <span className="pixel">PETAL BREAK</span>
          </div>
          <Sprite art={iconArt('strawberry')} className="sticker" />
          <div className="slots">
            <span />
            <span />
          </div>
          <div className="power">
            ON <span className="knob" /> OFF
          </div>
        </div>

        <div className="bezel">
          <div className="screen">
            <div className="titlebar">
              <span>{title}</span>
              {hearts && (
                <span
                  className="hearts"
                  role="img"
                  aria-label={`${hearts.filled} of ${hearts.total} games done today`}
                >
                  {Array.from({ length: hearts.total }, (_, i) => (
                    <Sprite key={i} art={i < hearts.filled ? heart : emptyHeart} />
                  ))}
                </span>
              )}
            </div>
            <main className="screen-body" id="screen">
              {children}
            </main>
          </div>
          <div className="speaker" aria-hidden="true">
            <span className="screw" />
            <span className="grill">
              {Array.from({ length: 14 }, (_, i) => (
                <span key={i} />
              ))}
            </span>
            <span className="screw" />
          </div>
        </div>

        <nav className="deck" aria-label="Device buttons">
          <div className="dpad">
            <span className="arm v" aria-hidden="true" />
            <span className="arm h" aria-hidden="true" />
            <button
              type="button"
              className="heart-btn"
              onClick={() => onNavigate('garden')}
              aria-label="Garden (home)"
              aria-current={active === 'garden' ? 'page' : undefined}
            >
              <Sprite art={heart} />
            </button>
          </div>
          <div className="round-buttons" aria-hidden="true">
            {['var(--pink)', 'var(--mint)', 'var(--blue)', 'var(--butter)'].map((c) => (
              <button key={c} type="button" tabIndex={-1} className="round" style={{ ['--c' as string]: c }} />
            ))}
          </div>
          <div className="keys">
            <NavKey view="week" label="WEEK" color="var(--peach)" active={active} onNavigate={onNavigate} />
            <NavKey view="how" label="HOW TO" color="var(--blue)" active={active} onNavigate={onNavigate} />
            <NavKey view="about" label="ABOUT" color="var(--lavender)" active={active} onNavigate={onNavigate} />
          </div>
        </nav>
      </div>
    </div>
  )
}

function NavKey({
  view,
  label,
  color,
  active,
  onNavigate,
}: {
  view: NavView
  label: string
  color: string
  active?: NavView | null
  onNavigate: (v: NavView) => void
}) {
  return (
    <button
      type="button"
      className="key"
      style={{ ['--k' as string]: color }}
      aria-current={active === view ? 'page' : undefined}
      onClick={() => onNavigate(view)}
    >
      {label}
    </button>
  )
}
