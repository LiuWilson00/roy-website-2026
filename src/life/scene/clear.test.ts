/**
 * MW-31：居民的行為要合理——船不穿過天體、地勤車不離開平台、補給艦不撞太空站。
 */
import { describe, expect, it } from 'vitest'
import { BODY_ANCHORS, stationPose } from '../../engine/galaxy'
import type { BodyId } from '../types'
import type { Out3 } from './behaviors'
import { BERTH_PERIOD, berthAt, DOCKED, HAND, PORT } from './berth'
import { SOLIDS, steerClear } from './clear'
import { convoyShip, innerLaneShip, LANES, laneShip } from './lanes'
import { TUG_LANE, TUG_SCALE, tugAngle } from './pad'
import { PIECE_CAST, piecePath, PIECES, type PieceId } from './stage'

const P: Out3 = [0, 0, 0]
/** 離最近的天體表面多遠（負的＝在裡面） */
const gap = (p: Out3) => Math.min(...SOLIDS.map((s) => Math.hypot(p[0] - s.x, p[1] - s.y, p[2] - s.z) - BODY_ANCHORS[s.id].radius))

describe('船不穿過天體', () => {
  it('steerClear：任何直線穿過任何天體都被推到表面以外，而且路徑連續', () => {
    let closest = 1e9
    let step = 0
    for (const s of SOLIDS) {
      for (let ox = -s.r * 2; ox <= s.r * 2; ox += s.r / 3.1) {
        for (let oy = -s.r * 2; oy <= s.r * 2; oy += s.r / 2.7) {
          let prev: Out3 | null = null
          for (let z = s.z + s.r * 6; z > s.z - s.r * 6; z -= 0.2) {
            P[0] = s.x + ox
            P[1] = s.y + oy
            P[2] = z
            steerClear(P, 1)
            closest = Math.min(closest, gap(P))
            if (prev) step = Math.max(step, Math.hypot(P[0] - prev[0], P[1] - prev[1]))
            prev = [...P]
          }
        }
      }
    }
    expect(closest).toBeGreaterThan(0.9)
    expect(step).toBeLessThan(0.45)
  })
  it('內航道：偵察機與貨船沿路都在天體外面', () => {
    for (const portrait of [false, true]) {
      for (let camZ = 0; camZ > -860; camZ -= 60) {
        for (let seed = 40; seed < 46; seed++) {
          for (let t = 0; t < 120; t += 1.7) {
            innerLaneShip(P, 'hauler', seed, t, camZ, portrait)
            steerClear(P, 2)
            expect(gap(P)).toBeGreaterThan(1.9)
          }
        }
      }
    }
  })
  it('遠景航道本來就離天體很遠（橫式）', () => {
    for (const lane of [LANES.A, LANES.B]) {
      for (let camZ = 0; camZ > -860; camZ -= 60) {
        for (let t = 0; t < 200; t += 5) {
          laneShip(P, lane, 'ark', 3, t, camZ)
          expect(gap(P)).toBeGreaterThan(20)
          convoyShip(P, lane, 'hauler', 1, 3, t, camZ)
          expect(gap(P)).toBeGreaterThan(20)
        }
      }
    }
  })
  it('大型相遇的船：在每一站的相機開演，都不進到任何天體裡面', () => {
    const stops: Partial<Record<PieceId, { cam: readonly number[]; side: 1 | -1 }[]>> = {
      launch: [{ cam: [0, 0.5, 8.5], side: 1 }],
      origin: [{ cam: stationPose(BODY_ANCHORS.homeworld, false).cam, side: 1 }],
      works: (Object.keys(BODY_ANCHORS) as BodyId[]).filter((b) => b.startsWith('planet-')).map((b) => ({ cam: stationPose(BODY_ANCHORS[b], false).cam, side: BODY_ANCHORS[b].side })),
      signal: [{ cam: stationPose(BODY_ANCHORS['signal-station'], false).cam, side: 1 }],
    }
    for (const id of Object.keys(stops) as PieceId[]) {
      if (PIECES[id].pack !== 'ships') continue
      const { count, depth } = PIECE_CAST[id]
      const h = Math.tan((50 * Math.PI) / 360) * depth
      for (const { cam, side } of stops[id] ?? []) {
        for (const aspect of [0.46, 1.33, 1.78, 2.2]) {
          for (let i = 0; i < count; i++) {
            let low = 1e9
            for (let u = 0; u <= 1; u += 0.004) {
              piecePath(P, id, i, u, side, h * aspect, h)
              P[0] += cam[0]
              P[1] += cam[1]
              P[2] += cam[2] - depth
              steerClear(P, 2)
              low = Math.min(low, gap(P))
            }
            expect(low, `${id} ${i}`).toBeGreaterThan(1.9)
          }
        }
      }
    }
  })
})

describe('發射平台的地勤車', () => {
  // tools/blender/bodies.py：起降墊半徑 0.56、甲板 1.0、夾臂塔內緣 0.78（底座 0.85）
  const R = BODY_ANCHORS.launchpad.radius
  const half = { len: 0.357 * TUG_SCALE, wid: 0.207 * TUG_SCALE }
  it('整台車都在甲板上：不壓起降墊、不撞塔、不出平台', () => {
    expect(TUG_LANE - half.wid).toBeGreaterThan(0.56 * R)
    expect(Math.hypot(TUG_LANE + half.wid, half.len)).toBeLessThan(0.78 * R)
  })
  it('角度連續、會停下來、停的位置不碰夾臂塔；兩台永遠隔半圈', () => {
    let prev = tugAngle(0, 0, 2).ang
    let parked = 0
    for (let t = 0; t < 90; t += 0.05) {
      const a = tugAngle(t, 0, 2)
      expect(a.ang - prev).toBeGreaterThanOrEqual(-1e-9)
      expect(a.ang - prev).toBeLessThan(0.03)
      expect(tugAngle(t, 1, 2).ang - a.ang).toBeCloseTo(Math.PI, 9)
      if (!a.moving && t > 1) {
        parked++
        // 塔在 45°、135°…，底座半寬 0.08 × 平台半徑；車頭到塔底座之間要有空隙
        const q = (((a.ang - Math.PI / 4) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)
        const arc = Math.min(q, Math.PI / 2 - q) * TUG_LANE
        expect(arc).toBeGreaterThan(half.len + 0.08 * R)
      }
      prev = a.ang
    }
    expect(parked).toBeGreaterThan(400)
  })
})

describe('訊號站的泊位', () => {
  const S = BODY_ANCHORS['signal-station']
  it('補給艦：路徑連續、靠好時機頭貼著對接環、其他時候不進到太空站裡', () => {
    let prev: Out3 | null = null
    for (let t = 0.05; t < BERTH_PERIOD; t += 0.05) {
      const { phase, fade } = berthAt(P, t)
      const p: Out3 = [...P]
      if (prev) expect(Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2])).toBeLessThan(0.8)
      if (phase === 'docked') expect(p).toEqual(DOCKED)
      // 居住環外緣 0.79、太陽能板 0.93（× 半徑）
      expect(Math.hypot(p[0] - S.pos[0], p[1] - S.pos[1], p[2] - S.pos[2])).toBeGreaterThan(S.radius * 0.93 + 0.5)
      expect(fade).toBeGreaterThanOrEqual(0)
      prev = p
    }
    // 頭尾是淡出的（循環回起點看不到瞬移）
    expect(berthAt(P, 0).fade).toBe(0)
    expect(berthAt(P, BERTH_PERIOD - 0.01).fade).toBeLessThan(0.02)
  })
  it('引導員站在船的航道外面，也不碰太空站', () => {
    for (let t = 0; t < BERTH_PERIOD; t += 0.05) {
      berthAt(P, t)
      expect(Math.hypot(P[0] - HAND[0], P[1] - HAND[1], P[2] - HAND[2])).toBeGreaterThan(1)
    }
    expect(Math.hypot(HAND[0] - PORT[0], HAND[2] - PORT[2])).toBeGreaterThan(1)
    expect(Math.hypot(HAND[0] - S.pos[0], HAND[1] - S.pos[1], HAND[2] - S.pos[2])).toBeGreaterThan(S.radius)
  })
})
