import { describe, expect, it } from 'vitest'
import { SECTORS } from '../content/voyage'
import { BEACONS, BODY_ANCHORS, buildCameraKeys, sampleCamera, stationPose, trailPose } from './galaxy'
import { buildLayout, MOBILE_SCROLL_SCALE, planHeights } from './layout'
import { v3 } from './math'

describe('BODY_ANCHORS', () => {
  it('voyage.ts 列的每個天體都有錨點', () => {
    for (const def of SECTORS) for (const id of def.bodies) expect(BODY_ANCHORS[id]).toBeDefined()
  })
  it('MW-30：Window Seat 接在 HypeLink 之後、左右交錯，後面的天體都在它之後', () => {
    const ws = BODY_ANCHORS['planet-window-seat']
    const hl = BODY_ANCHORS['planet-hypelink']
    expect(ws.pos[2]).toBeLessThan(hl.pos[2])
    expect(ws.side).toBe(-hl.side)
    expect(BODY_ANCHORS['asteroid-belt'].pos[2]).toBeLessThan(ws.pos[2] - 40)
    expect(BODY_ANCHORS['signal-station'].pos[2]).toBeLessThan(BODY_ANCHORS['asteroid-belt'].pos[2])
    const works = SECTORS.find((s) => s.id === 'works')!.bodies
    expect(works[works.length - 1]).toBe('planet-window-seat')
  })
})

describe.each([
  ['桌機橫式', buildLayout(), false],
  ['手機直式', buildLayout(planHeights(MOBILE_SCROLL_SCALE)), true],
] as const)('相機路徑（%s）', (_name, layout, portrait) => {
  const keys = buildCameraKeys(layout, portrait)
  it('key 的位置嚴格遞增、落在航程內', () => {
    for (let i = 1; i < keys.length; i++) expect(keys[i].at).toBeGreaterThan(keys[i - 1].at)
    expect(keys[0].at).toBe(0)
    expect(keys[keys.length - 1].at).toBeLessThanOrEqual(layout.maxVh)
  })
  it('整段取樣都是有限值、相鄰取樣不會瞬移', () => {
    let prev = sampleCamera(keys, 0)
    for (let s = 0; s <= layout.maxVh; s += 0.5) {
      const pose = sampleCamera(keys, s)
      for (const n of [...pose.cam, ...pose.look, pose.roll]) expect(Number.isFinite(n)).toBe(true)
      // 曲速那段最快：0.5vh 也不該跳超過幾個單位
      expect(v3.dist(pose.cam, prev.cam)).toBeLessThan(6)
      prev = pose
    }
  })
  it('停在每顆星球的站時，相機就在停留姿勢附近、整體往 −Z 前進', () => {
    for (const st of layout.stations) {
      if (st.sectorId !== 'works' || !st.bodyId) continue
      const pose = sampleCamera(keys, st.atVh)
      const want = stationPose(BODY_ANCHORS[st.bodyId], portrait)
      expect(v3.dist(pose.cam, want.cam)).toBeLessThan(BODY_ANCHORS[st.bodyId].radius * 1.2)
    }
    expect(sampleCamera(keys, layout.maxVh).cam[2]).toBeLessThan(sampleCamera(keys, 0).cam[2] - 500)
  })
  it('MW-31：整段飛行不會穿進任何一顆星球', () => {
    const planets = Object.entries(BODY_ANCHORS).filter(([id]) => id.startsWith('planet-') || id === 'homeworld')
    for (let s = 0; s <= layout.maxVh; s += 0.5) {
      const { cam } = sampleCamera(keys, s)
      for (const [id, a] of planets) expect(v3.dist(cam, a.pos), `${id} @${s}`).toBeGreaterThan(a.radius * 1.1)
    }
  })
})

/** 把世界座標投影到 NDC（−1…1；y 往上為正），不依賴 three */
function project(pose: { cam: readonly number[]; look: readonly number[] }, p: readonly number[], aspect: number, fovDeg = 50) {
  const sub = (a: readonly number[], b: readonly number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const cross = (a: readonly number[], b: readonly number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const norm = (a: readonly number[]) => a.map((n) => n / Math.hypot(...a))
  const f = norm(sub(pose.look, pose.cam))
  const r = norm(cross(f, [0, 1, 0]))
  const u = cross(r, f)
  const d = sub(p, pose.cam)
  const depth = dot(d, f)
  const tan = Math.tan((fovDeg * Math.PI) / 360)
  return { x: dot(d, r) / (depth * tan * aspect), y: dot(d, u) / (depth * tan), depth }
}

describe('手機直式的航跡構圖（MW-13）', () => {
  const ASPECT = 390 / 844
  it('相機經過每顆航標時，那顆在畫面上半部（底部抽屜上方）、不出左右邊', () => {
    BEACONS.forEach((b, i) => {
      const p = project(trailPose(i, true), b, ASPECT)
      expect(p.depth).toBeGreaterThan(0)
      // 抽屜上緣約在 NDC y 0.16（畫面 42% 處），頂列下緣約 0.86
      expect(p.y).toBeGreaterThan(0.25)
      expect(p.y).toBeLessThan(0.8)
      expect(Math.abs(p.x)).toBeLessThan(0.75)
    })
  })
  it('下一顆航標也在畫面裡、比目前這顆高（航跡往前往上延伸）', () => {
    for (let i = 0; i < BEACONS.length - 1; i++) {
      const pose = trailPose(i, true)
      const now = project(pose, BEACONS[i], ASPECT)
      const next = project(pose, BEACONS[i + 1], ASPECT)
      expect(Math.abs(next.x)).toBeLessThan(0.95)
      expect(next.y).toBeGreaterThan(now.y)
      expect(next.y).toBeLessThan(0.9)
    }
  })
  it('MW-31：停在每顆作品星球時，前面沒有別顆星球擋著', () => {
    const planets = Object.entries(BODY_ANCHORS).filter(([id]) => id.startsWith('planet-'))
    for (const portrait of [false, true]) {
      const aspect = portrait ? ASPECT : 1440 / 900
      for (const [id, a] of planets) {
        const pose = stationPose(a, portrait)
        const hero = project(pose, a.pos, aspect)
        for (const [other, b] of planets) {
          if (other === id) continue
          const p = project(pose, b.pos, aspect)
          if (p.depth <= 0 || p.depth >= hero.depth) continue
          const k = Math.tan((25 * Math.PI) / 180)
          const gap = Math.hypot((p.x - hero.x) * aspect, p.y - hero.y) - a.radius / (hero.depth * k) - b.radius / (p.depth * k)
          expect(gap, `${other} 擋到 ${id}`).toBeGreaterThan(0)
        }
      }
    }
  })
  it('橫式的姿勢沒變：航標仍在面板的另一側', () => {
    const p = project(trailPose(0, false), BEACONS[0], 1440 / 900)
    expect(p.x * BODY_ANCHORS.beacon.side).toBeGreaterThan(0)
  })
})
