import { describe, expect, it } from 'vitest'
import { leaderPath } from './leader'

const card = { left: 100, top: 200, right: 600, bottom: 700 }

describe('leaderPath', () => {
  it('星球在右邊：從右側邊出去，終點落在星球邊緣、朝卡片這一側', () => {
    const l = leaderPath(card, { x: 1000, y: 450, r: 150 })
    expect(l).not.toBeNull()
    expect(l!.start).toEqual({ x: 600, y: 450 })
    expect(Math.hypot(l!.end.x - 1000, l!.end.y - 450)).toBeCloseTo(150, 0)
    expect(l!.end.x).toBeLessThan(1000)
    expect(l!.d).toBe('M600,450 L628,450 L850,450')
  })
  it('星球在左邊：從左側邊出去；起點的高度夾在卡片內（避開切角）', () => {
    const l = leaderPath(card, { x: -200, y: 50, r: 80 })
    expect(l!.start).toEqual({ x: 100, y: 224 })
    expect(l!.end.x).toBeGreaterThan(-200)
  })
  it('星球在卡片正上方（手機）：從上緣出去', () => {
    const l = leaderPath(card, { x: 300, y: 40, r: 60 })
    expect(l!.start).toEqual({ x: 300, y: 200 })
    expect(l!.end.y).toBeCloseTo(100, 0)
  })
  it('星球被卡片蓋住、或已經貼著卡片：不畫', () => {
    expect(leaderPath(card, { x: 300, y: 400, r: 50 })).toBeNull()
    expect(leaderPath(card, { x: 700, y: 450, r: 90 })).toBeNull()
  })
})
