import { describe, expect, it } from 'vitest'
import { TAIL_MAX, tailLength } from './tail'

const run = (from: number, dy: number, frames: number) => {
  let v = from
  for (let i = 0; i < frames; i++) v = tailLength(v, dy)
  return v
}

describe('星圖尾光', () => {
  it('朝移動方向長出來，不超過上限', () => {
    expect(run(0, 2, 60)).toBeGreaterThan(10)
    expect(run(0, -2, 60)).toBeLessThan(-10)
    expect(Math.abs(run(0, 500, 200))).toBeLessThanOrEqual(TAIL_MAX)
  })
  it('停下來一秒內完全歸零，之後不再變', () => {
    expect(run(TAIL_MAX, 0, 60)).toBe(0)
    expect(run(-TAIL_MAX, 0, 60)).toBe(0)
    expect(tailLength(0, 0)).toBe(0)
  })
})
