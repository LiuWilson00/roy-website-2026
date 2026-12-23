import { describe, expect, it } from 'vitest'
import { BODY_ANCHORS, stationPose } from '../galaxy'
import { GUIDE_SOLIDS, guideClearance } from './clearance'

/** 跟 Guide.tsx 一樣：相機前方 5 單位、天體那一側下方 */
const irisAt = (cam: readonly number[], side: number, aspect: number) => {
  const h = Math.tan((50 * Math.PI) / 360) * 5
  return { x: cam[0] + side * h * aspect * 0.6, y: cam[1] - h * 0.48, z: cam[2] - 5 }
}
const REACH = 0.85

describe('IRIS 不插進天體', () => {
  it('每一站（含停留時的漂移、各種畫面比例）：縮放後跟所有天體都不相交', () => {
    for (const s of GUIDE_SOLIDS) {
      const a = BODY_ANCHORS[s.id]
      for (const aspect of [1.2, 1.6, 1.78, 2.3]) {
        for (let drift = 0; drift <= 1; drift += 0.1) {
          const c = stationPose(a, false).cam
          const cam = [c[0] + a.side * a.radius * 0.5 * drift, c[1] + a.radius * 0.12 * drift, c[2] - a.radius * 0.45 * drift]
          const at = irisAt(cam, a.side, aspect)
          const f = guideClearance({ x: cam[0], y: cam[1], z: cam[2] }, at, REACH)
          const p = [cam[0] + (at.x - cam[0]) * f, cam[1] + (at.y - cam[1]) * f, cam[2] + (at.z - cam[2]) * f]
          for (const o of GUIDE_SOLIDS) expect(Math.hypot(p[0] - o.x, p[1] - o.y, p[2] - o.z), `${s.id} ${aspect}`).toBeGreaterThanOrEqual(o.r + REACH * f - 1e-6)
          // 不會貼到鏡頭上
          expect(f, s.id).toBeGreaterThan(0.4)
        }
      }
    }
  })
  it('回報的那一站（CADASU SaaS）原本會相交，現在會讓開；離天體很遠時不動', () => {
    const a = BODY_ANCHORS['planet-cadasu-saas']
    const c = stationPose(a, false).cam
    const cam = [c[0] + a.side * a.radius * 0.5, c[1] + a.radius * 0.12, c[2] - a.radius * 0.45]
    expect(guideClearance({ x: cam[0], y: cam[1], z: cam[2] }, irisAt(cam, a.side, 1.78), REACH)).toBeLessThan(0.95)
    expect(guideClearance({ x: 0, y: 0, z: -230 }, { x: 1, y: -1, z: -235 }, REACH)).toBe(1)
  })
})
