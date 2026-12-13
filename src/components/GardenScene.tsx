import { ALL_GAMES, GAMES, type GameId } from '../games/types'
import { MAX_STAGE, STAGE_NAMES, WILT_NAMES } from '../lib/growth'
import { PixelGroup } from '../pixel/Sprite'
import { PLANT_H, PLANT_W, plantArt } from '../pixel/plants'
import { BEDS, PATIO_Y, SCENE_H, SCENE_W, sceneArt } from '../pixel/scene'

interface GardenSceneProps {
  stages: Record<GameId, number>
  treeStage: number
  /** 0 happy to 3 very wilted. */
  wilt?: number
  onSelect?: (id: GameId) => void
  selected?: GameId | null
  /** Plots that just grew, for a gentle sparkle. */
  justGrew?: GameId[]
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`

export function GardenScene({ stages, treeStage, wilt = 0, onSelect, selected, justGrew = [] }: GardenSceneProps) {
  return (
    <div className={`garden-scene wilt-${wilt}`}>
      <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} shapeRendering="crispEdges" aria-hidden="true">
        <PixelGroup art={sceneArt(treeStage)} />
        {ALL_GAMES.map((id, i) => {
          const bed = BEDS[i]
          const art = plantArt(id, stages[id], wilt)
          const baseY = bed.y + 4 - (PLANT_H - 2)
          const cx = bed.x + bed.w / 2
          // one plant in the middle, two fill the bed once it is established
          const xs = stages[id] >= 2 ? [cx - PLANT_W / 2 - 7, cx - PLANT_W / 2 + 7] : [cx - PLANT_W / 2]
          return (
            <g key={id}>
              {xs.map((x, k) => (
                <g key={k} transform={k === 1 ? `translate(${x + PLANT_W} ${baseY}) scale(-1 1)` : `translate(${x} ${baseY})`}>
                  <PixelGroup art={art} />
                </g>
              ))}
            </g>
          )
        })}
      </svg>

      <div className="petals" aria-hidden="true">
        {Array.from({ length: 4 + treeStage * 2 }, (_, i) => (
          <span key={i} style={{ ['--i' as string]: i }} />
        ))}
      </div>

      {ALL_GAMES.map((id, i) => {
        const bed = BEDS[i]
        const meta = GAMES[id]
        const top = bed.y - 34
        const stage = stages[id]
        const style = {
          left: pct(bed.x - 2, SCENE_W),
          width: pct(bed.w + 4, SCENE_W),
          top: pct(top, SCENE_H),
          height: pct(PATIO_Y + 14 - top, SCENE_H),
          ['--plot' as string]: `var(${meta.colorVar})`,
        }
        const label = `${meta.plant} bed, grown by ${meta.name}. ${STAGE_NAMES[stage]}, stage ${stage} of ${MAX_STAGE}.${wilt ? ` ${WILT_NAMES[wilt]}.` : ''}`
        const content = (
          <>
            {justGrew.includes(id) && <span className="grew-sparkle" aria-hidden="true">✦</span>}
            {stage === MAX_STAGE && !wilt && <span className="bloom-sparkle" aria-hidden="true">✧</span>}
            {wilt > 0 && stage > 0 && <span className="thirst-drop" aria-hidden="true">💧</span>}
            <span className="plot-label pixel">{meta.plant.toUpperCase()}</span>
          </>
        )
        return onSelect ? (
          <button
            key={id}
            type="button"
            className="plot"
            style={style}
            aria-label={label}
            aria-pressed={selected === id}
            onClick={() => onSelect(id)}
          >
            {content}
          </button>
        ) : (
          <div key={id} className="plot" style={style} role="img" aria-label={label}>
            {content}
          </div>
        )
      })}
    </div>
  )
}
