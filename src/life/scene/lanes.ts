/**
 * 航道設定檔（LIFE.md §2.1）＋位置的純函式。世界座標，航線沿 −Z。數值都可以調。不 import three。
 */
import type { BodyId, SectorId, ShipKind } from '../types'
import { isOnStage } from '../../content/voyage'
import { BODY_ANCHORS } from '../../engine/galaxy'
import { hash, mix, smooth, type Out3 } from './behaviors'

/** 只更新相機附近的：視窗 [camZ − ahead, camZ + behind] */
export const WINDOW = { ahead: 170, behind: 40 } as const
const SPAN = WINDOW.ahead + WINDOW.behind
// 回傳值重用（每幀呼叫，不配置記憶體）
const WRAP = { z: 0, lap: 0 }
const INNER: { fade: number; dir: 1 | -1 } = { fade: 0, dir: 1 }

export interface LaneDef {
  x: readonly [number, number]
  y: readonly [number, number]
  /** z 的方向：−1＝跟訪客同向（往 −Z）、1＝逆向 */
  dir: 1 | -1
}

export const LANES = {
  /** A 北航道（far）：貨船、殖民船，跟訪客同向 */
  A: { x: [55, 80], y: [12, 25], dir: -1 },
  /** B 南航道（far）：貨船、偵察機，逆向 */
  B: { x: [-85, -60], y: [-18, -8], dir: 1 },
} as const satisfies Record<string, LaneDef>

/** C 內航道（mid）：離航線多遠、多高。每一段走在該站天體的同一側（bodySideAt） */
export const LANE_C = { dist: [14, 22], y: [5, 9] } as const

/** 直式：航道的 x 縮成幾倍、y 縮成幾倍再往上抬多少 */
export const PORTRAIT_LANE = { x: 0.28, y: 0.5, lift: 6 } as const

/** 單位／秒 */
export const SPEED: Record<ShipKind, readonly [number, number]> = {
  ark: [1.2, 1.2],
  hauler: [2.5, 3.5],
  tender: [2, 2],
  scout: [7, 9],
}

/** 遠景的船太小看不到，放大一點（雛形的假設，可調） */
export const FAR_SCALE: Record<ShipKind, number> = { hauler: 2.8, scout: 3, tender: 2.2, ark: 2.2 }

/** 每一區遠景同時有幾艘（LIFE.md §2.2）。曲速時全部淡出 */
export const FAR_DENSITY: Record<SectorId, Partial<Record<ShipKind, number>>> = {
  launch: {},
  origin: { hauler: 4, ark: 1 },
  trail: { hauler: 8, scout: 4 },
  constellation: { hauler: 4, ark: 1 },
  works: { hauler: 8, scout: 4 },
  belt: { hauler: 4, scout: 2 },
  signal: { hauler: 8, ark: 1, scout: 2 },
}

/** MW-25 遠景的貨船排成船隊：每隊幾艘、前後間距、每往後一艘往外／往上錯開多少（梯形編隊）、護航機離領頭船多遠 */
export const CONVOY = { size: 4, gap: 13, echelon: [2.6, 1.1], escort: [7, 4] } as const

/** 內航道的偵察機：哪些區域有 */
export const MID_SCOUT_SECTORS: readonly SectorId[] = ['origin', 'trail', 'works', 'belt', 'signal']
/** MW-25 內航道的貨船（中景、看得清楚的那種）：哪些區域有 */
export const MID_HAULER_SECTORS: readonly SectorId[] = ['origin', 'trail', 'works', 'belt', 'signal']

/** 把世界 z 摺進相機附近的視窗；lap 是摺了幾圈（出視窗回來時換種子用） */
export function wrapZ(raw: number, camZ: number): { z: number; lap: number } {
  const lo = camZ - WINDOW.ahead
  const k = Math.floor((raw - lo) / SPAN)
  WRAP.z = raw - k * SPAN
  WRAP.lap = k
  return WRAP
}

/** 視窗兩端的淡入淡出（0…1）：不會看到船憑空出現 */
export function windowFade(z: number, camZ: number): number {
  const lo = camZ - WINDOW.ahead
  return smooth(Math.min(z - lo, lo + SPAN - z) / 18)
}

/**
 * 遠景航道上的一艘船：位置＝(時間, 種子) 的純函式，在視窗內循環；出視窗就帶著新的 x／y 從另一頭回來。
 * 回傳淡入淡出（0…1）。
 */
export function laneShip(out: Out3, lane: LaneDef, kind: ShipKind, seed: number, t: number, camZ: number, portrait = false): number {
  const speed = mix(SPEED[kind][0], SPEED[kind][1], hash(seed, 1))
  const { z, lap } = wrapZ(hash(seed, 2) * SPAN + lane.dir * speed * t, camZ)
  out[0] = mix(lane.x[0], lane.x[1], hash(seed + lap * 0.37, 3))
  out[1] = mix(lane.y[0], lane.y[1], hash(seed + lap * 0.37, 4))
  out[2] = z
  if (portrait) {
    // 直式畫面很窄（水平視角只有橫式的 1/4）：航道往中間收，南航道翻到上面（下面是抽屜）
    out[0] *= PORTRAIT_LANE.x
    out[1] = Math.abs(out[1]) * PORTRAIT_LANE.y + PORTRAIT_LANE.lift
  }
  return windowFade(z, camZ)
}

/**
 * 船隊裡的一艘：convoy＝第幾隊（決定航道上的位置與速度）、member＝隊裡第幾艘（0＝領頭；可以是小數，護航機用）。
 * 同一隊的速度一樣、一路縱隊往後排、稍微往外往上錯開。回傳淡入淡出。
 */
export function convoyShip(out: Out3, lane: LaneDef, kind: ShipKind, convoy: number, member: number, t: number, camZ: number, portrait = false): number {
  const seed = 31 + convoy * 7.31
  const speed = mix(SPEED[kind][0], SPEED[kind][1], hash(seed, 1))
  const { z, lap } = wrapZ(hash(seed, 2) * SPAN + lane.dir * speed * t - lane.dir * member * CONVOY.gap, camZ)
  const out0 = lane.x[0] < 0 ? -1 : 1
  // 領頭船的位置留一點邊，後面的才不會排出航道
  out[0] = mix(lane.x[0], lane.x[1], 0.15 + 0.4 * hash(seed + lap * 0.37, 3)) + out0 * member * CONVOY.echelon[0]
  out[1] = mix(lane.y[0], lane.y[1], 0.1 + 0.5 * hash(seed + lap * 0.37, 4)) + member * CONVOY.echelon[1]
  out[2] = z
  if (portrait) {
    out[0] *= PORTRAIT_LANE.x
    out[1] = Math.abs(out[1]) * PORTRAIT_LANE.y + PORTRAIT_LANE.lift
  }
  return windowFade(z, camZ)
}

/** 有站的天體，沿 z 由近到遠 */
const STOPS: readonly { z: number; side: number }[] = (Object.keys(BODY_ANCHORS) as BodyId[])
  .filter((id) => id !== 'beacon' && id !== 'planet-cadasu-saas' && isOnStage(id))
  .map((id) => ({ z: BODY_ANCHORS[id].pos[2], side: BODY_ANCHORS[id].side as number }))
  .sort((a, b) => b.z - a.z)

/**
 * 世界 z 那一段，天體在哪一側（−1 左 … 1 右；兩站之間平滑過渡）。內航道的船走這一側，面板在另一側。
 */
export function bodySideAt(z: number): number {
  if (z >= STOPS[0].z) return STOPS[0].side
  for (let i = 0; i < STOPS.length - 1; i++) {
    const a = STOPS[i]
    const b = STOPS[i + 1]
    if (z <= a.z && z >= b.z) {
      // 靠近站的 30% 貼在那一側，中間才換邊
      const u = (a.z - z) / Math.max(1e-6, a.z - b.z)
      return mix(a.side, b.side, smooth((u - 0.3) / 0.4))
    }
  }
  return STOPS[STOPS.length - 1].side
}

/** 內航道（mid）上的一艘船。dir：1 逆向、−1 同向（由種子決定）。回傳淡入淡出 */
export function innerLaneShip(out: Out3, kind: ShipKind, seed: number, t: number, camZ: number, portrait = false): { fade: number; dir: 1 | -1 } {
  const dir = hash(seed, 5) < 0.5 ? 1 : -1
  const speed = mix(SPEED[kind][0], SPEED[kind][1], hash(seed, 1)) * 0.6
  const { z, lap } = wrapZ(hash(seed, 2) * SPAN + dir * speed * t, camZ)
  const side = bodySideAt(z)
  out[0] = side * mix(LANE_C.dist[0], LANE_C.dist[1], hash(seed + lap * 0.37, 3))
  out[1] = mix(LANE_C.y[0], LANE_C.y[1], hash(seed + lap * 0.37, 4))
  out[2] = z
  if (portrait) {
    out[0] *= PORTRAIT_LANE.x
    out[1] += PORTRAIT_LANE.lift
  }
  // 換邊的那一小段（|side| 小）會橫越航線：淡掉
  INNER.fade = windowFade(z, camZ) * smooth((Math.abs(side) - 0.55) / 0.3)
  INNER.dir = dir
  return INNER
}
