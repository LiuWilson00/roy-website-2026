import { describe, expect, it } from 'vitest'
import { isCaseClose, parseHash } from './hashRoute'
import { decideTier } from './tier'

const desktop = { webgl2: true, touch: false, deviceMemory: 16, cores: 10 }

describe('decideTier', () => {
  it('?tier= 強制並鎖住', () => {
    expect(decideTier({ ...desktop, forced: 'low' })).toEqual({ tier: 'low', locked: true })
    expect(decideTier({ ...desktop, forced: 'bogus', renderer: 'Apple M2' }).tier).toBe('high')
  })
  it('reduced-motion／沒有 WebGL2／Save-Data／手動減少動態 → static', () => {
    expect(decideTier({ ...desktop, reducedMotion: true }).tier).toBe('static')
    expect(decideTier({ ...desktop, webgl2: false }).tier).toBe('static')
    expect(decideTier({ ...desktop, saveData: true }).tier).toBe('static')
    expect(decideTier({ ...desktop, userReduced: true }).tier).toBe('static')
  })
  it('桌機：獨顯或 Apple Silicon → high，內顯 → mid', () => {
    expect(decideTier({ ...desktop, renderer: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)' }).tier).toBe('high')
    expect(decideTier({ ...desktop, renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070)' }).tier).toBe('high')
    expect(decideTier({ ...desktop, renderer: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)' }).tier).toBe('mid')
    expect(decideTier({ ...desktop, renderer: 'Apple M2', deviceMemory: 4 }).tier).toBe('mid')
  })
  it('觸控：最高 mid；低記憶體或少核心 → low', () => {
    expect(decideTier({ ...desktop, touch: true, renderer: 'Apple GPU' }).tier).toBe('mid')
    expect(decideTier({ ...desktop, touch: true, deviceMemory: 4 }).tier).toBe('low')
    expect(decideTier({ ...desktop, touch: true, cores: 4 }).tier).toBe('low')
  })
  it('軟體繪製 → low', () => {
    expect(decideTier({ ...desktop, renderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))' }).tier).toBe('low')
  })
})

describe('parseHash', () => {
  it('區域與 case study 深連結', () => {
    expect(parseHash('#origin')).toEqual({ sector: 'origin', slug: null })
    expect(parseHash('#works')).toEqual({ sector: 'works', slug: null })
    expect(parseHash('#works/cadasu-pro')).toEqual({ sector: 'works', slug: 'cadasu-pro' })
    expect(parseHash('#origin/x')).toEqual({ sector: 'origin', slug: null })
    expect(parseHash('')).toEqual({ sector: null, slug: null })
    expect(parseHash('#nope')).toEqual({ sector: null, slug: null })
  })
})

describe('isCaseClose', () => {
  it('關掉 case study 的 hash 變化不算深連結（留在原地）', () => {
    expect(isCaseClose('http://x/#works/ghost', 'http://x/#works')).toBe(true)
    expect(isCaseClose('http://x/?debug=1#works/ghost', 'http://x/?debug=1')).toBe(true)
    expect(isCaseClose('http://x/#works/ghost', 'http://x/#constellation')).toBe(true)
  })
  it('換區、開案例、換案例照舊', () => {
    expect(isCaseClose('http://x/#works', 'http://x/#origin')).toBe(false)
    expect(isCaseClose('http://x/#works', 'http://x/#works/ghost')).toBe(false)
    expect(isCaseClose('http://x/#works/ghost', 'http://x/#works/laushu')).toBe(false)
    expect(isCaseClose('http://x/', 'http://x/#signal')).toBe(false)
  })
})
