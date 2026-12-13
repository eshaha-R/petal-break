import { describe, expect, it } from 'vitest'
import { dailyScene, hitTarget, ICON, itemKey, TARGETS } from '../games/peekABloom/scene'
import { addDays } from '../lib/date'

const center = (it: { x: number; y: number }) => ({ x: it.x + ICON / 2, y: it.y + ICON / 2 })

describe('Peek-a-Bloom scene generator', () => {
  it('is deterministic per date and break, and differs between breaks', () => {
    expect(dailyScene('2026-12-13', 1)).toEqual(dailyScene('2026-12-13', 1))
    expect(dailyScene('2026-12-13', 0).art).not.toEqual(dailyScene('2026-12-13', 1).art)
  })

  it('every target is unique in the scene and clear enough to find, for 60 days of breaks', () => {
    let key = '2026-01-01'
    for (let i = 0; i < 60; i++, key = addDays(key, 1)) {
      for (const round of [0, 1, 2]) {
        const scene = dailyScene(key, round)
        expect(scene.targets).toHaveLength(TARGETS)
        expect(scene.items.length).toBeGreaterThan(TARGETS + 20)
        for (const t of scene.targets) {
          // exactly one object with this shape and colour
          expect(scene.items.filter((o) => itemKey(o) === itemKey(t))).toHaveLength(1)
          // no other object sits on top of its centre
          for (const o of scene.items) {
            if (o === t) continue
            expect((o.x - t.x) ** 2 + (o.y - t.y) ** 2).toBeGreaterThanOrEqual(13 * 13)
          }
          expect(t.x).toBeGreaterThanOrEqual(0)
          expect(t.y).toBeGreaterThanOrEqual(0)
        }
      }
    }
  })

  it('includes look-alikes: target shapes in other colours', () => {
    const scene = dailyScene('2026-12-13', 0)
    const lookalikes = scene.items.filter(
      (o) => !scene.targets.includes(o) && scene.targets.some((t) => t.icon === o.icon),
    )
    expect(lookalikes.length).toBeGreaterThan(5)
  })

  it('hits a target near its centre and ignores found ones and empty taps', () => {
    const scene = dailyScene('2026-12-13', 2)
    const c = center(scene.targets[3])
    expect(hitTarget(scene, c.x + 3, c.y - 2, [])).toBe(3)
    expect(hitTarget(scene, c.x, c.y, [3])).toBe(-1)
    expect(hitTarget(scene, -50, -50, [])).toBe(-1)
  })
})
