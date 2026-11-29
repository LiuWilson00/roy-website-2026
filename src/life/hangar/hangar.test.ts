import { describe, expect, it } from 'vitest'
import { DEFAULT_APPEARANCE, GLOWS, PAINTS, PARTS, PART_SLOTS } from '..'
import type { IrisAppearance } from '../types'
import { PAINT_KEYS, finishParams, swapScale } from '../scene/iris/math'
import { hangarPose, isDefaultAppearance, nearestRest, resolveLook, SLOT_YAW } from './look'
import { initialPanel, nextIndex, panelReducer } from './reducer'

const make = (patch: Partial<IrisAppearance> = {}, parts: Partial<IrisAppearance['parts']> = {}): IrisAppearance => ({
  ...DEFAULT_APPEARANCE,
  ...patch,
  parts: { ...DEFAULT_APPEARANCE.parts, ...parts },
})

describe('resolveLook：外觀 → 引擎吃的顏色與節點', () => {
  it('預設外觀＝不動模型：沒有塗裝、沒有零件、尾跡跟區域色', () => {
    const look = resolveLook(DEFAULT_APPEARANCE)
    expect(look).toEqual({ name: 'IRIS', glow: '#3DE8FF', trail: null, paint: null, parts: { thruster: null, antenna: null, wing: null, charm: null } })
    expect(isDefaultAppearance(DEFAULT_APPEARANCE)).toBe(true)
    expect(isDefaultAppearance(make({ name: 'SUDO' }))).toBe(false)
  })

  it('每個塗裝都解析成四個顏色＋表面（出廠除外）', () => {
    for (const p of PAINTS) {
      const look = resolveLook(make({ paint: p.id }))
      if (p.id === 'factory') expect(look.paint).toBeNull()
      else expect(look.paint).toEqual({ hull: p.hull, nacelle: p.nacelle, wing: p.wing, dark: p.dark, finish: p.finish })
    }
  })

  it('發光色與尾跡：選了顏色就是那個色碼，rainbow 原樣傳', () => {
    for (const g of GLOWS) {
      if (g.id !== 'rainbow') expect(resolveLook(make({ glow: g.id })).glow).toBe(g.color)
      const trail = resolveLook(make({ trail: g.id })).trail
      expect(trail).toBe(g.id === 'rainbow' ? 'rainbow' : g.id === 'cyan' ? null : g.color)
    }
  })

  it('每個零件：原廠是 null，其餘是 catalog 的節點與成對與否', () => {
    for (const def of PARTS) {
      const look = resolveLook(make({}, { [def.slot]: def.id }))
      expect(look.parts[def.slot]).toEqual(def.node ? { node: def.node, paired: def.paired } : null)
      for (const other of PART_SLOTS) if (other !== def.slot) expect(look.parts[other]).toBeNull()
    }
  })

  it('名字照傳', () => {
    expect(resolveLook(make({ name: '小白' })).name).toBe('小白')
  })
})

describe('材質參數', () => {
  it('solid 不改任何參數', () => {
    for (const key of PAINT_KEYS) expect(finishParams('solid', key)).toEqual({})
  })
  it('ghost：機身半透明＋自發光，深色件不透明', () => {
    expect(finishParams('ghost', 'Hull').opacity).toBe(0.55)
    expect(finishParams('ghost', 'Hull').emissive).toBeGreaterThan(0)
    expect(finishParams('ghost', 'Gunmetal')).toEqual({})
  })
  it('metal：低粗糙度＋一點自發光（不拉 metalness）', () => {
    expect(finishParams('metal', 'Hull')).toEqual({ roughness: 0.25, emissive: 0.12 })
  })
  it('換裝縮放：0.6 → 彈過 1 → 停在 1', () => {
    expect(swapScale(0)).toBeCloseTo(0.6)
    expect(swapScale(1)).toBe(1)
    expect(swapScale(2)).toBe(1)
    expect(Math.max(...Array.from({ length: 20 }, (_, i) => swapScale(i / 20)))).toBeGreaterThan(1)
  })
})

describe('機庫姿勢', () => {
  it('桌機：IRIS 在面板左邊的空間中央；手機：在上半部中央', () => {
    const d = hangarPose(1440, 900)
    expect(d.cx).toBeLessThan(-0.2)
    expect(d.cx).toBeGreaterThan(-1)
    const m = hangarPose(390, 844)
    expect(m.cx).toBe(0)
    expect(m.cy).toBeGreaterThan(0.4)
    expect(m.size).toBeLessThan(d.size)
  })
  it('放手後回到最近一圈的 rest（轉了三圈不倒轉回來）', () => {
    const tau = Math.PI * 2
    expect(nearestRest(3 * tau + 0.4)).toBeCloseTo(3 * tau)
    expect(nearestRest(-0.2)).toBeCloseTo(0)
    expect(nearestRest(0.1, SLOT_YAW.thruster)).toBeCloseTo(SLOT_YAW.thruster)
  })
})

describe('panelReducer', () => {
  it('換分頁會清掉確認與提示', () => {
    let s = initialPanel()
    s = panelReducer(s, { type: 'reset:ask' })
    s = panelReducer(s, { type: 'hint', id: 'paint:gold' })
    expect(s.confirmReset).toBe(true)
    s = panelReducer(s, { type: 'tab', tab: 'parts' })
    expect(s).toMatchObject({ tab: 'parts', confirmReset: false, lockedHint: null })
  })
  it('還原預設：ask → done／cancel 都回到未確認', () => {
    const asked = panelReducer(initialPanel(), { type: 'reset:ask' })
    expect(panelReducer(asked, { type: 'reset:done' }).confirmReset).toBe(false)
    expect(panelReducer(asked, { type: 'reset:cancel' }).confirmReset).toBe(false)
  })
  it('沒變就回同一個物件；seen 不重複', () => {
    const s = initialPanel('glow', ['paint:gold'])
    expect(panelReducer(s, { type: 'tab', tab: 'glow' })).toBe(s)
    expect(panelReducer(s, { type: 'seen', id: 'paint:gold' })).toBe(s)
    expect(panelReducer(s, { type: 'seen', id: 'charm:flag' }).seen).toEqual(['paint:gold', 'charm:flag'])
  })
  it('radiogroup 的方向鍵頭尾相接', () => {
    expect(nextIndex('ArrowRight', 3, 4)).toBe(0)
    expect(nextIndex('ArrowLeft', 0, 4)).toBe(3)
    expect(nextIndex('Home', 2, 4)).toBe(0)
    expect(nextIndex('End', 2, 4)).toBe(3)
    expect(nextIndex('a', 2, 4)).toBeNull()
  })
})
