/**
 * MW-21 的純函式（LIFE.md §6.6）：keepOut、航道與行為（位置連續、留在天體那一側）、tier 數量、時機與焦點預算。
 */
import { describe, expect, it } from 'vitest'
import { BODY_ANCHORS, stationPose } from '../../engine/galaxy'
import { RESIDENTS } from '../catalog'
import { SPEECH, speechVerdict } from '../residents/bridge'
import { figure8, flicker, hash, hop, orbit, pingPong, pokeBump, rise, type Out3 } from './behaviors'
import { aboveDrawer, bandBottom, KEEP_OUT, keepOut, lensFade, liftToBand, PORTRAIT_BAND } from './keepOut'
import { JELLY_SPOTS } from './residents/creatures'
import { bodySideAt, FAR_DENSITY, innerLaneShip, LANES, laneShip, PORTRAIT_LANE, WINDOW, wrapZ } from './lanes'
import { allocate, canStartEncounter, ENCOUNTER_RULES, ENCOUNTERS, residentCount, TOTAL_CAP } from './plan'

const ndc = (fraction: number) => fraction * 2 - 1

describe('keepOut：居民不壓在面板上', () => {
  it('換場中（沒有站）沒有禁區', () => {
    expect(keepOut(-0.9, 0, 1, false, false)).toBe(1)
    expect(keepOut(0.9, -0.9, -1, true, false)).toBe(1)
  })
  it('橫式、天體在右：左邊 0–48% 是禁區，邊緣 6% 內淡出', () => {
    expect(keepOut(ndc(0.2), 0, 1, false, true)).toBe(0)
    expect(keepOut(ndc(KEEP_OUT.panel), 0, 1, false, true)).toBe(0)
    expect(keepOut(ndc(0.51), 0, 1, false, true)).toBeCloseTo(0.5, 5)
    expect(keepOut(ndc(0.54), 0, 1, false, true)).toBeCloseTo(1, 5)
    expect(keepOut(ndc(0.9), 0, 1, false, true)).toBe(1)
  })
  it('橫式、天體在左：右邊 52–100% 是禁區', () => {
    expect(keepOut(ndc(0.8), 0, -1, false, true)).toBe(0)
    expect(keepOut(ndc(0.52), 0, -1, false, true)).toBeCloseTo(0, 5)
    expect(keepOut(ndc(0.49), 0, -1, false, true)).toBeCloseTo(0.5, 5)
    expect(keepOut(ndc(0.1), 0, -1, false, true)).toBe(1)
  })
  it('直式：下方 58% 是禁區，跟左右無關', () => {
    // ndcY 1＝最上面；由上往下 42% 的位置＝禁區的邊
    expect(keepOut(0, 1 - 2 * 0.2, 1, true, true)).toBe(1)
    expect(keepOut(-0.9, 1 - 2 * 0.2, -1, true, true)).toBe(1)
    expect(keepOut(0, 1 - 2 * 0.42, 1, true, true)).toBeCloseTo(0, 5)
    expect(keepOut(0, 1 - 2 * 0.39, 1, true, true)).toBeCloseTo(0.5, 5)
    expect(keepOut(0, -0.5, 1, true, true)).toBe(0)
  })
  it('case study／機庫開著：全螢幕都是禁區', () => {
    expect(keepOut(0.9, 0.9, 1, false, false, true)).toBe(0)
  })
  it('永遠在 0…1 之間、往禁區走是單調遞減', () => {
    let prev = 1
    for (let u = 1; u >= 0; u -= 0.01) {
      const v = keepOut(ndc(u), 0, 1, false, true)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
      expect(v).toBeLessThanOrEqual(prev + 1e-9)
      prev = v
    }
  })
})

describe('直式：量到的面板上緣與上方的帶子', () => {
  it('aboveDrawer：面板上緣以上才看得見，邊緣 6% 內淡出', () => {
    // 面板上緣在 23%（作品區的卡片）
    expect(aboveDrawer(1 - 2 * 0.1, 0.23)).toBe(1)
    expect(aboveDrawer(1 - 2 * 0.2, 0.23)).toBeCloseTo(0.5, 5)
    expect(aboveDrawer(1 - 2 * 0.23, 0.23)).toBeCloseTo(0, 5)
    expect(aboveDrawer(1 - 2 * 0.6, 0.23)).toBe(0)
    // 沒有面板
    expect(aboveDrawer(-0.9, 1)).toBeCloseTo(0.83, 1)
  })
  it('liftToBand：不管原本在哪（包括畫面外），都落在帶子裡、不壓到面板', () => {
    const out: [number, number] = [0, 0]
    for (const panelTop of [1, 0.42, 0.23, 0.12]) {
      for (const hasStation of [true, false]) {
        const bottom = bandBottom(hasStation, panelTop)
        for (let x = -6; x <= 6; x += 0.5) {
          for (let y = -3; y <= 3; y += 0.5) {
            liftToBand(x, y, bottom, out)
            const v = (1 - out[1]) / 2
            expect(Math.abs(out[0])).toBeLessThanOrEqual(PORTRAIT_BAND.xMax)
            expect(v).toBeGreaterThanOrEqual(PORTRAIT_BAND.top - 1e-9)
            expect(v).toBeLessThanOrEqual(Math.max(PORTRAIT_BAND.top, bottom) + 1e-9)
            if (hasStation && bottom > PORTRAIT_BAND.top) expect(aboveDrawer(out[1], panelTop)).toBe(1)
          }
        }
      }
    }
  })
  it('liftToBand：保留左右與上下的順序', () => {
    const a: [number, number] = [0, 0]
    const b: [number, number] = [0, 0]
    liftToBand(-2, -0.5, 0.32, a)
    liftToBand(3, 0.5, 0.32, b)
    expect(b[0]).toBeGreaterThan(a[0])
    expect(b[1]).toBeGreaterThan(a[1])
  })
})

describe('航道', () => {
  const out: Out3 = [0, 0, 0]

  it('wrapZ：永遠落在相機附近的視窗裡', () => {
    for (const camZ of [8, -40, -333.3, -790]) {
      for (const raw of [-5000, -1, 0, 123.4, 9999]) {
        const { z } = wrapZ(raw, camZ)
        expect(z).toBeGreaterThanOrEqual(camZ - WINDOW.ahead - 1e-6)
        expect(z).toBeLessThan(camZ + WINDOW.behind + 1e-6)
      }
    }
  })

  it('遠景的船待在自己的航道裡、照航道的方向走、位置連續（除了出視窗回來的那一下）', () => {
    for (const [lane, kind] of [
      [LANES.A, 'hauler'],
      [LANES.B, 'scout'],
    ] as const) {
      for (let seed = 1; seed < 6; seed++) {
        let prevZ: number | null = null
        let jumps = 0
        for (let t = 0; t < 120; t += 0.1) {
          laneShip(out, lane, kind, seed, t, -300)
          expect(out[0]).toBeGreaterThanOrEqual(lane.x[0])
          expect(out[0]).toBeLessThanOrEqual(lane.x[1])
          expect(out[1]).toBeGreaterThanOrEqual(lane.y[0])
          expect(out[1]).toBeLessThanOrEqual(lane.y[1])
          if (prevZ !== null) {
            const dz = out[2] - prevZ
            if (Math.abs(dz) > 5) jumps++
            else expect(Math.sign(dz)).toBe(lane.dir)
          }
          prevZ = out[2]
        }
        // 120 秒最多繞視窗幾圈
        expect(jumps).toBeLessThanOrEqual(6)
      }
    }
  })

  it('船的位置跟捲動無關：相機不動的時候，同一個 (時間, 種子) 永遠同一個位置', () => {
    const a: Out3 = [0, 0, 0]
    const b: Out3 = [0, 0, 0]
    laneShip(a, LANES.A, 'hauler', 3, 42.5, -200)
    laneShip(b, LANES.A, 'hauler', 3, 42.5, -200)
    expect(a).toEqual(b)
  })

  it('視窗兩端淡出（不會憑空出現）', () => {
    let min = 1
    for (let t = 0; t < 200; t += 0.05) {
      const fade = laneShip(out, LANES.B, 'scout', 2, t, -300)
      const edge = Math.min(out[2] - (-300 - WINDOW.ahead), -300 + WINDOW.behind - out[2])
      if (edge < 0.5) min = Math.min(min, fade)
      expect(fade).toBeGreaterThanOrEqual(0)
      expect(fade).toBeLessThanOrEqual(1)
    }
    expect(min).toBeLessThan(0.01)
  })

  it('直式：航道往中間收、都在上半部（下面是抽屜）', () => {
    for (const lane of [LANES.A, LANES.B]) {
      for (let t = 0; t < 60; t += 3) {
        laneShip(out, lane, 'hauler', 2, t, -300, true)
        expect(Math.abs(out[0])).toBeLessThanOrEqual(85 * PORTRAIT_LANE.x + 1e-9)
        expect(out[1]).toBeGreaterThan(0)
      }
    }
  })

  it('bodySideAt：站的位置＝那顆天體的那一側', () => {
    for (const id of ['homeworld', 'planet-ghost', 'planet-shangliu', 'planet-hypelink', 'planet-window-seat', 'signal-station'] as const) {
      expect(bodySideAt(BODY_ANCHORS[id].pos[2])).toBeCloseTo(BODY_ANCHORS[id].side, 5)
    }
    for (let z = 10; z > -870; z -= 3) {
      expect(Math.abs(bodySideAt(z))).toBeLessThanOrEqual(1 + 1e-9)
    }
  })

  it('內航道的船留在天體那一側：看得見的時候 x 跟 bodySideAt 同號、離航線 ≥ 14', () => {
    for (let seed = 1; seed < 5; seed++) {
      for (let t = 0; t < 300; t += 0.5) {
        const { fade } = innerLaneShip(out, 'scout', seed, t, -450)
        if (fade < 0.5) continue
        expect(Math.sign(out[0])).toBe(Math.sign(bodySideAt(out[2])))
        expect(Math.abs(out[0])).toBeGreaterThanOrEqual(14 * 0.55)
      }
    }
  })

  it('每一區的遠景密度不超過 high 的總上限', () => {
    for (const d of Object.values(FAR_DENSITY)) {
      const total = Object.values(d).reduce((a, b) => a + (b ?? 0), 0)
      expect(total).toBeLessThanOrEqual(TOTAL_CAP.far.high)
    }
  })
})

describe('行為', () => {
  const out: Out3 = [0, 0, 0]

  it('orbit：到中心的距離恆為半徑、位置連續', () => {
    let prev: Out3 | null = null
    for (let a = 0; a < 7; a += 0.05) {
      orbit(out, 7, 0, -340, 6, 0.5, 0.2, a)
      expect(Math.hypot(out[0] - 7, out[1], out[2] + 340)).toBeCloseTo(6, 6)
      if (prev) expect(Math.hypot(out[0] - prev[0], out[1] - prev[1], out[2] - prev[2])).toBeLessThan(0.4)
      prev = [...out]
    }
  })

  it('pingPong：0…1…0 來回、連續、去程回程方向相反', () => {
    let prev = pingPong(0, 10).u
    for (let t = 0.05; t < 30; t += 0.05) {
      const { u, dir } = pingPong(t, 10)
      expect(u).toBeGreaterThanOrEqual(0)
      expect(u).toBeLessThanOrEqual(1)
      expect(Math.abs(u - prev)).toBeLessThan(0.03)
      // 折返的那一步不看方向
      if (Math.abs(u - prev) > 1e-6 && u > 0.02 && u < 0.98) expect(Math.sign(u - prev)).toBe(dir)
      prev = u
    }
  })

  it('figure8：待在範圍裡、一圈回到原點', () => {
    figure8(out, 12, 7, -214, 8, 5, 1.6, 0)
    const start: Out3 = [...out]
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      figure8(out, 12, 7, -214, 8, 5, 1.6, a)
      expect(Math.abs(out[0] - 12)).toBeLessThanOrEqual(8 + 1e-9)
      expect(Math.abs(out[2] + 214)).toBeLessThanOrEqual(5 + 1e-9)
    }
    figure8(out, 12, 7, -214, 8, 5, 1.6, Math.PI * 2)
    expect(out[0]).toBeCloseTo(start[0], 6)
    expect(out[2]).toBeCloseTo(start[2], 6)
  })

  it('rise：在範圍裡往上漂，回到底下的那一下是淡出的', () => {
    let prevY = rise(0, 0.3, 8, 0.2).y
    for (let t = 0.05; t < 80; t += 0.05) {
      const { y, fade } = rise(t, 0.3, 8, 0.2)
      expect(Math.abs(y)).toBeLessThanOrEqual(4)
      if (y < prevY) expect(fade).toBeLessThan(0.05)
      prevY = y
    }
  })

  it('hop：節點在範圍內、停著的時候 u＝0', () => {
    let dwell = 0
    for (let t = 0; t < 30; t += 0.02) {
      const h = hop(3, t, 12)
      expect(h.from).toBeGreaterThanOrEqual(0)
      expect(h.from).toBeLessThan(12)
      expect(h.to).toBeLessThan(12)
      expect(h.u).toBeGreaterThanOrEqual(0)
      expect(h.u).toBeLessThanOrEqual(1)
      if (h.u === 0) dwell++
    }
    expect(dwell).toBeGreaterThan(700)
  })

  it('hash／flicker／pokeBump 的範圍', () => {
    for (let i = 0; i < 200; i++) {
      expect(hash(i * 0.37, i)).toBeGreaterThanOrEqual(0)
      expect(hash(i * 0.37, i)).toBeLessThan(1)
      expect(flicker(i, i * 0.3)).toBeGreaterThanOrEqual(0.15)
      expect(flicker(i, i * 0.3)).toBeLessThanOrEqual(1)
    }
    expect(pokeBump(0)).toBe(0)
    expect(pokeBump(1)).toBe(0)
    expect(pokeBump(0.1)).toBeGreaterThan(0.3)
  })
})

describe('tier 數量與降級', () => {
  it('static 沒有居民', () => {
    for (const r of RESIDENTS) expect(residentCount(r.kind, 'static', false)).toBe(0)
  })
  it('high ≥ mid ≥ low；觸控再 ×0.6、至少 1', () => {
    for (const r of RESIDENTS) {
      const hi = residentCount(r.kind, 'high', false)
      const mid = residentCount(r.kind, 'mid', false)
      const low = residentCount(r.kind, 'low', false)
      expect(hi).toBeGreaterThanOrEqual(mid)
      expect(mid).toBeGreaterThanOrEqual(low)
      const touch = residentCount(r.kind, 'mid', true)
      expect(touch).toBeLessThanOrEqual(mid)
      expect(touch).toBe(mid === 0 ? 0 : Math.max(1, Math.round(mid * 0.6)))
    }
  })
  it('allocate：加總不超過上限、排前面的先拿', () => {
    expect(allocate([8, 1, 3], 14)).toEqual([8, 1, 3])
    expect(allocate([8, 1, 3], 7)).toEqual([7, 0, 0])
    expect(allocate([4, 1, 2], TOTAL_CAP.far.mid)).toEqual([4, 1, 2])
    expect(allocate([2, 1, 5], 4).reduce((a, b) => a + b, 0)).toBe(4)
  })
  it('近景事件：mid 沒有編隊、low 沒有事件', () => {
    expect(ENCOUNTERS.high).toContain('formation')
    expect(ENCOUNTERS.mid).not.toContain('formation')
    expect(ENCOUNTERS.low).toHaveLength(0)
  })
})

describe('近景事件的時機', () => {
  const base = { hasStation: false, sinceArrive: 1e6, blocked: false, sinceLast: 1e6, doneThisSector: false }
  it('換場中可以開始', () => expect(canStartEncounter(base)).toBe(true))
  it('到站後要閒置 ≥ 6 秒', () => {
    expect(canStartEncounter({ ...base, hasStation: true, sinceArrive: 2 })).toBe(false)
    expect(canStartEncounter({ ...base, hasStation: true, sinceArrive: ENCOUNTER_RULES.idle })).toBe(true)
  })
  it('曲速／跳站／覆蓋層、間隔不到 25 秒、這一區已經有過：都不開始', () => {
    expect(canStartEncounter({ ...base, blocked: true })).toBe(false)
    expect(canStartEncounter({ ...base, sinceLast: 24 })).toBe(false)
    expect(canStartEncounter({ ...base, doneThisSector: true })).toBe(false)
  })
})

describe('台詞的焦點預算', () => {
  const base = { now: 100_000, lastAt: -Infinity, muted: false, irisSpeaking: false }
  it('沒人在講就講', () => expect(speechVerdict(base)).toBe('say'))
  it('靜音不講', () => expect(speechVerdict({ ...base, muted: true })).toBe('drop'))
  it('IRIS 在講：排隊', () => expect(speechVerdict({ ...base, irisSpeaking: true })).toBe('wait'))
  it('兩句之間 ≥ 6 秒', () => {
    expect(speechVerdict({ ...base, lastAt: base.now - SPEECH.gap + 1 })).toBe('drop')
    expect(speechVerdict({ ...base, lastAt: base.now - SPEECH.gap })).toBe('say')
  })
})

describe('MW-31：居民不貼著鏡頭', () => {
  it('lensFade：貼臉看不見、拉開距離就完全看得見、大隻的要更遠', () => {
    expect(lensFade(2, 0.6)).toBe(0)
    expect(lensFade(20, 0.6)).toBe(1)
    expect(lensFade(8, 4)).toBeLessThan(lensFade(8, 0.6))
  })
  it('每個水母出沒點都不在任何一站的相機旁邊（6 單位內）', () => {
    for (const a of Object.values(BODY_ANCHORS)) {
      const { cam } = stationPose(a, false)
      for (const s of JELLY_SPOTS) expect(Math.hypot(cam[0] - s.c[0], cam[1] - s.c[1], cam[2] - s.c[2])).toBeGreaterThan(6)
    }
  })
})
