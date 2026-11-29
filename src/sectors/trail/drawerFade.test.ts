import { describe, expect, it } from 'vitest'
import { drawerFadeLine } from './drawerFade'

describe('trail drawerFadeLine（MW-18：航跡線在手機抽屜範圍內淡出）', () => {
  it('抽屜上緣換成 gl_FragCoord.y（framebuffer px，從底部算）', () => {
    // 844 高的 iPhone、抽屜上緣在 42svh ≈ 354.5px、dpr 3
    expect(drawerFadeLine({ top: 354.5, bottom: 800 }, 844, 3)).toBeCloseTo((844 - 354.5) * 3)
    expect(drawerFadeLine({ top: 400, bottom: 800 }, 844, 1)).toBe(444)
  })

  it('抽屜不在畫面上（還沒進來或已經捲走）→ 0＝不淡出', () => {
    expect(drawerFadeLine({ top: 900, bottom: 1300 }, 844, 2)).toBe(0)
    expect(drawerFadeLine({ top: -500, bottom: -10 }, 844, 2)).toBe(0)
  })

  it('沒有抽屜 → 0', () => {
    expect(drawerFadeLine(null, 844, 2)).toBe(0)
  })
})
