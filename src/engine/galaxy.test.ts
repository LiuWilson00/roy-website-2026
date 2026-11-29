import { describe, expect, it } from 'vitest'
import { SECTORS } from '../content/voyage'
import { BODY_ANCHORS, buildCameraKeys, sampleCamera, stationPose } from './galaxy'
import { buildLayout, MOBILE_SCROLL_SCALE, planHeights } from './layout'
import { v3 } from './math'

describe('BODY_ANCHORS', () => {
  it('voyage.ts 列的每個天體都有錨點', () => {
    for (const def of SECTORS) for (const id of def.bodies) expect(BODY_ANCHORS[id]).toBeDefined()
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
})
