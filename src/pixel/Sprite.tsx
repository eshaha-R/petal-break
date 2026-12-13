import { memo, type CSSProperties } from 'react'
import { toRuns, type PixelArt } from './canvas'

interface SpriteProps {
  art: PixelArt
  /** Accessible name. Omit for decorative sprites. */
  label?: string
  className?: string
  style?: CSSProperties
}

export const Sprite = memo(function Sprite({ art, label, className, style }: SpriteProps) {
  return (
    <svg
      viewBox={`0 0 ${art.w} ${art.h}`}
      shapeRendering="crispEdges"
      className={className}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <PixelGroup art={art} />
    </svg>
  )
})

/** Render pixel art inside an existing SVG at (x, y). */
export function PixelGroup({ art, x = 0, y = 0 }: { art: PixelArt; x?: number; y?: number }) {
  return (
    <g transform={x || y ? `translate(${x} ${y})` : undefined}>
      {toRuns(art).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.len} height={1} fill={r.color} />
      ))}
    </g>
  )
}
