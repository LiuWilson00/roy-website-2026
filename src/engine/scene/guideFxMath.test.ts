import { describe, expect, it } from 'vitest'
import { cursorLean, emitRate } from './guideFxMath'

describe('emitRate', () => {
  it('停著（idle／scan／dock／sleep）不噴', () => {
    for (const mode of ['idle', 'scan', 'dock', 'sleep'] as const) expect(emitRate(mode, 200, 0)).toBe(0)
  })
  it('cruise：越快越多，有上限；方向不影響', () => {
    expect(emitRate('cruise', 10, 0)).toBeLessThan(emitRate('cruise', 60, 0))
    expect(emitRate('cruise', -60, 0)).toBe(emitRate('cruise', 60, 0))
    expect(emitRate('cruise', 9999, 0)).toBe(110)
  })
  it('boost 比 cruise 的上限還多', () => {
    expect(emitRate('boost', 0, 1)).toBeGreaterThan(emitRate('cruise', 9999, 0))
  })
})

describe('cursorLean', () => {
  it('游標在 IRIS 右邊 → 正值；在同一點 → 0', () => {
    expect(cursorLean(0.8, 0.2)).toBeGreaterThan(0)
    expect(cursorLean(0.2, 0.2)).toBe(0)
    expect(cursorLean(-0.5, 0.2)).toBeLessThan(0)
  })
  it('夾在 ±gain', () => {
    expect(cursorLean(1, -1)).toBe(0.45)
    expect(cursorLean(-1, 1, 0.3)).toBe(-0.3)
  })
})
