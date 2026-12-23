/**
 * MW-25 的純函式：船隊（convoyShip）、大型相遇的時機（canStartPiece／directStage）與路徑（piecePath）、招牌細節的節拍（duty）。
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { SECTORS } from '../../content'
import { duty, type Out3 } from './behaviors'
import { CONVOY, convoyShip, FAR_DENSITY, LANES, MID_HAULER_SECTORS, MID_SCOUT_SECTORS, WINDOW } from './lanes'
import { TOTAL_CAP } from './plan'
import { canStartPiece, directStage, PIECE_CAST, pieceFade, piecePath, PIECES, stage, STAGE_RULES, stageReady, type PieceId, type StageInput } from './stage'

const out: Out3 = [0, 0, 0]
const IDS = Object.keys(PIECES) as PieceId[]

describe('遠景船隊', () => {
  it('同一隊：速度一樣、一路縱隊（前後間距固定）、往外往上錯開', () => {
    for (const lane of [LANES.A, LANES.B]) {
      const lead: Out3 = [0, 0, 0]
      for (let t = 0; t < 60; t += 7) {
        convoyShip(lead, lane, 'hauler', 1, 0, t, -300)
        for (let m = 1; m < CONVOY.size; m++) {
          convoyShip(out, lane, 'hauler', 1, m, t, -300)
          // 還在同一圈（沒有被摺到視窗另一頭）的時候：間距剛好 m × gap、在領頭船的後面
          const dz = (out[2] - lead[2]) * -lane.dir
          if (Math.abs(Math.abs(dz) - m * CONVOY.gap) < 1e-6) {
            expect(dz).toBeCloseTo(m * CONVOY.gap, 6)
            expect(Math.abs(out[0])).toBeGreaterThan(Math.abs(lead[0]))
            expect(out[1]).toBeGreaterThan(lead[1])
          }
        }
      }
    }
  })
  it('船隊待在面板碰不到的遠處（|x| ≥ 55）、留在視窗裡、照航道的方向走', () => {
    for (let convoy = 0; convoy < 4; convoy++) {
      for (let m = 0; m < CONVOY.size; m++) {
        let prev: number | null = null
        for (let t = 0; t < 90; t += 0.25) {
          convoyShip(out, LANES.A, 'hauler', convoy, m, t, -300)
          expect(Math.abs(out[0])).toBeGreaterThanOrEqual(55)
          expect(out[2]).toBeGreaterThanOrEqual(-300 - WINDOW.ahead - 1e-6)
          expect(out[2]).toBeLessThan(-300 + WINDOW.behind + 1e-6)
          if (prev !== null && Math.abs(out[2] - prev) < 5) expect(Math.sign(out[2] - prev)).toBe(LANES.A.dir)
          prev = out[2]
        }
      }
    }
  })
  it('每一區的遠景密度不超過 high 的總上限；開場、星圖、小行星帶、訊號站沒有中景的貨船（MW-31：主角不是船）', () => {
    for (const d of Object.values(FAR_DENSITY)) expect(Object.values(d).reduce((a, b) => a + (b ?? 0), 0)).toBeLessThanOrEqual(TOTAL_CAP.far.high)
    for (const id of ['launch', 'constellation', 'belt', 'signal'] as const) {
      expect(MID_HAULER_SECTORS).not.toContain(id)
      expect(MID_SCOUT_SECTORS).not.toContain(id)
    }
  })
})

describe('大型相遇：每個區域一場', () => {
  it('七個區域各有一場', () => {
    for (const s of SECTORS) {
      expect(PIECES[s.id], s.id).toBeTruthy()
      expect(PIECE_CAST[s.id].count).toBeGreaterThan(0)
    }
  })
  it('路徑對進度連續（不會瞬移）、每個演員的位置都是有限的數', () => {
    for (const id of IDS) {
      for (let i = 0; i < PIECE_CAST[id].count; i++) {
        let prev: Out3 | null = null
        for (let u = 0; u <= 1.0001; u += 0.01) {
          piecePath(out, id, i, u, 1, 20, 12)
          for (const v of out) expect(Number.isFinite(v)).toBe(true)
          if (prev) expect(Math.hypot(out[0] - prev[0], out[1] - prev[1], out[2] - prev[2])).toBeLessThan(4)
          prev = [out[0], out[1], out[2]]
        }
      }
    }
  })
  it('路徑左右對稱：天體在左就整場鏡射到左邊（面板在另一側）', () => {
    const a: Out3 = [0, 0, 0]
    for (const id of ['origin', 'constellation'] as const) {
      for (const u of [0.1, 0.5, 0.9]) {
        piecePath(a, id, 0, u, 1, 20, 12)
        piecePath(out, id, 0, u, -1, 20, 12)
        expect(out[0]).toBeCloseTo(-a[0], 6)
        expect(out[1]).toBeCloseTo(a[1], 6)
      }
    }
  })
  it('星鯨從天體那一側的畫面外游進來，中途在畫面上半部', () => {
    piecePath(out, 'constellation', 0, 0, 1, 20, 12)
    expect(out[0]).toBeGreaterThan(20)
    piecePath(out, 'constellation', 0, 0.4, 1, 20, 12)
    expect(Math.abs(out[0])).toBeLessThan(20)
    expect(out[1]).toBeGreaterThan(0)
  })
  it('淡入淡出：頭尾是 0、中間是 1', () => {
    expect(pieceFade(0, 10)).toBe(0)
    expect(pieceFade(5, 10)).toBe(1)
    expect(pieceFade(10, 10)).toBe(0)
    expect(pieceFade(11, 10)).toBe(0)
  })
})

describe('大型相遇的時機', () => {
  const idle = { piece: null, near: false, lastEnd: -1e6, played: {} }
  const base: StageInput = { sectorId: 'trail', sinceSector: 5, hasStation: false, sinceArrive: 1e6, blocked: false, t: 100 }
  it('換場中、進這一區夠久：可以開始', () => expect(canStartPiece(idle, base)).toBe(true))
  it('剛進這一區、剛到站：先不開始（不搶面板進場）', () => {
    expect(canStartPiece(idle, { ...base, sinceSector: STAGE_RULES.delay - 0.1 })).toBe(false)
    expect(canStartPiece(idle, { ...base, hasStation: true, sinceArrive: STAGE_RULES.arriveQuiet - 0.1 })).toBe(false)
    expect(canStartPiece(idle, { ...base, hasStation: true, sinceArrive: STAGE_RULES.arriveQuiet + 0.1 })).toBe(true)
  })
  it('一次只有一個會吸引注意的事件：近景事件進行中、另一場在演、曲速／覆蓋層：都不開始', () => {
    expect(canStartPiece({ ...idle, near: true }, base)).toBe(false)
    expect(canStartPiece({ ...idle, piece: 'origin' }, base)).toBe(false)
    expect(canStartPiece(idle, { ...base, blocked: true })).toBe(false)
    expect(canStartPiece({ ...idle, lastEnd: base.t - STAGE_RULES.gap + 1 }, base)).toBe(false)
  })
  it('一次航程不重複太多：同一區演過之後 cooldown 內不再演', () => {
    expect(canStartPiece({ ...idle, played: { trail: base.t - 10 } }, base)).toBe(false)
    expect(canStartPiece({ ...idle, played: { trail: base.t - STAGE_RULES.cooldown - 1 } }, base)).toBe(true)
    expect(canStartPiece({ ...idle, played: { origin: base.t - 10 } }, base)).toBe(true)
  })

  describe('directStage', () => {
    beforeEach(() => {
      Object.assign(stage, { piece: null, t0: 0, near: false, lastEnd: -1e6, played: {}, request: null, visible: 0 })
      stageReady.clear()
    })
    const tick = (t: number, over: Partial<StageInput> = {}) => directStage({ sectorId: 'trail', hasStation: false, sinceArrive: 1e6, blocked: false, t, ...over })
    it('演員還沒載好就不開始；載好之後進區 delay 秒開始，演完收掉、這一區不再演', () => {
      tick(0)
      tick(5)
      expect(stage.piece).toBe(null)
      stageReady.add('ships')
      tick(5.1)
      expect(stage.piece).toBe('trail')
      tick(5.1 + PIECES.trail.dur + 0.1)
      expect(stage.piece).toBe(null)
      tick(5.1 + PIECES.trail.dur + STAGE_RULES.gap + 1)
      expect(stage.piece).toBe(null)
    })
    it('曲速／跳站／覆蓋層：進行中的直接收掉', () => {
      stageReady.add('ships')
      tick(0)
      tick(3)
      expect(stage.piece).toBe('trail')
      tick(4, { blocked: true })
      expect(stage.piece).toBe(null)
    })
    it('驗收用的 request：不管規則直接演，並把正在演的收掉', () => {
      stageReady.add('ships')
      stageReady.add('creatures')
      tick(0)
      tick(3)
      stage.request = 'constellation'
      tick(3.1)
      tick(3.2)
      expect(stage.piece).toBe('constellation')
    })
  })
})

describe('duty：招牌細節的節拍', () => {
  it('每個週期剛好有 on 秒是開的，進度 0…1', () => {
    let on = 0
    for (let t = 0; t < 55; t += 0.01) {
      const d = duty(t, 3, 5.5, 1.8)
      if (d >= 0) {
        on++
        expect(d).toBeLessThan(1)
      } else expect(d).toBe(-1)
    }
    expect(on * 0.01).toBeCloseTo(18, 0)
  })
})
