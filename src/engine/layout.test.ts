import { describe, expect, it } from 'vitest'
import { SECTORS } from '../content/voyage'
import {
  buildLayout,
  MOBILE_SCROLL_SCALE,
  nearestStation,
  planHeights,
  sectorIndexAt,
  sectorProgressAt,
  stationAt,
  warpAt,
  warpProgressAt,
} from './layout'

describe('planHeights', () => {
  it('桌機照 voyage.ts 的 scrollVh（作品區 = 80 + 9×100）', () => {
    expect(planHeights(1)).toEqual([100, 200, 240, 160, 980, 180, 120])
  })
  it('手機是 0.7 倍，但每一區至少一個舞台高', () => {
    const h = planHeights(MOBILE_SCROLL_SCALE)
    expect(h.every((x) => x >= 100)).toBe(true)
    expect(h[1]).toBe(140)
    expect(h[0]).toBe(100)
  })
  it('手機的航跡不縮短（MW-13：8 顆航標要有捲動長度）', () => {
    expect(planHeights(MOBILE_SCROLL_SCALE)[2]).toBe(240)
  })
})

describe('buildLayout', () => {
  const layout = buildLayout()
  it('總長與最大捲動', () => {
    expect(layout.totalVh).toBe(1980)
    expect(layout.maxVh).toBe(1880)
  })
  it('區域範圍首尾相接、涵蓋 0…maxVh', () => {
    expect(layout.sectors[0].startVh).toBe(0)
    expect(layout.sectors[layout.sectors.length - 1].endVh).toBe(layout.maxVh)
    for (let i = 1; i < layout.sectors.length; i++) {
      expect(layout.sectors[i].startVh).toBe(layout.sectors[i - 1].endVh)
    }
  })
  it('站：一區一個，作品區每顆星球一個', () => {
    const works = SECTORS.find((s) => s.id === 'works')!
    expect(layout.stations).toHaveLength(SECTORS.length - 1 + works.bodies.length)
    expect(layout.stations.map((s) => s.index)).toEqual(layout.stations.map((_, i) => i))
    const at = layout.stations.map((s) => s.atVh)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
  })
  it('站的在場範圍不重疊', () => {
    for (let i = 1; i < layout.stations.length; i++) {
      expect(layout.stations[i].fromVh).toBeGreaterThan(layout.stations[i - 1].toVh)
    }
  })
  it('每個站的吸附點都捲得到', () => {
    for (const st of layout.stations) {
      expect(st.atVh).toBeGreaterThanOrEqual(0)
      expect(st.atVh).toBeLessThanOrEqual(layout.maxVh)
    }
  })
  it('手機版面一樣成立', () => {
    const m = buildLayout(planHeights(MOBILE_SCROLL_SCALE))
    for (let i = 1; i < m.stations.length; i++) {
      expect(m.stations[i].fromVh).toBeGreaterThan(m.stations[i - 1].toVh)
      expect(m.stations[i].atVh).toBeGreaterThan(m.stations[i - 1].atVh)
    }
  })
})

describe('查詢', () => {
  const layout = buildLayout()
  it('sectorIndexAt／sectorProgressAt', () => {
    expect(sectorIndexAt(layout, 0)).toBe(0)
    expect(sectorIndexAt(layout, 150)).toBe(1)
    expect(sectorIndexAt(layout, layout.maxVh)).toBe(6)
    expect(sectorProgressAt(layout.sectors[1], 150)).toBeCloseTo(0.5)
    expect(sectorProgressAt(layout.sectors[1], 0)).toBe(0)
    expect(sectorProgressAt(layout.sectors[1], 9999)).toBe(1)
  })
  it('stationAt：開頭在 launch、換場中是 null、星球在自己那段', () => {
    expect(stationAt(layout, 0)?.key).toBe('launch')
    expect(stationAt(layout, 60)).toBeNull()
    expect(stationAt(layout, 150)?.key).toBe('origin')
    expect(stationAt(layout, 800)?.key).toBe('planet-cadasu-pro')
    expect(stationAt(layout, layout.maxVh)?.key).toBe('signal')
  })
  it('nearestStation', () => {
    expect(nearestStation(layout, 110).key).toBe('origin')
    expect(nearestStation(layout, 1000).sectorId).toBe('works')
  })
  it('warpAt：只在作品區開頭那段，0→1→0', () => {
    const works = layout.sectors.find((s) => s.id === 'works')!
    expect(warpAt(layout, works.startVh - 1)).toBe(0)
    expect(warpAt(layout, works.warpEndVh! + 1)).toBe(0)
    expect(warpAt(layout, (works.startVh + works.warpEndVh!) / 2)).toBeCloseTo(1)
  })

  it('warpProgressAt：曲速段內 0→1 遞增，段外停在 0／1', () => {
    const works = layout.sectors.find((s) => s.id === 'works')!
    expect(warpProgressAt(layout, works.startVh - 10)).toBe(0)
    expect(warpProgressAt(layout, (works.startVh + works.warpEndVh!) / 2)).toBeCloseTo(0.5)
    expect(warpProgressAt(layout, works.warpEndVh! + 10)).toBe(1)
  })

  it('keeps every works planet station inside the pinned stage (desktop and mobile)', () => {
    for (const scale of [1, 0.7]) {
      const l = buildLayout(planHeights(scale))
      const w = l.sectors.find((s) => s.id === 'works')!
      for (const st of w.stations) {
        expect(st.atVh, `${st.key} @${scale}`).toBeGreaterThanOrEqual(w.pinStartVh)
        expect(st.toVh, `${st.key} @${scale}`).toBeLessThanOrEqual(w.pinEndVh)
      }
    }
  })
})
