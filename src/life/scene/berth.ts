/**
 * MW-31：訊號站的泊位在演什麼——補給艦一趟一趟進港、靠泊、離港，引導員在泊位旁邊打燈（純函式，不 import three，有測試）。
 * 太空站的模型固定轉到 SIGNAL_YAW（src/assets3d/bodies/signal-station.tsx 用同一個值），泊位才會一直在同一個地方。
 */
import { BODY_ANCHORS, SIGNAL_YAW } from '../../engine/galaxy'
import { smooth, type Out3 } from './behaviors'

const S = BODY_ANCHORS['signal-station']
/** 泊位朝外的方向（水平） */
const AX = Math.sin(SIGNAL_YAW)
const AZ = Math.cos(SIGNAL_YAW)
/** 對接環的世界座標（tools/blender/bodies.py：靠港臂末端 z 0.89、y −0.25） */
export const PORT: Out3 = [S.pos[0] + AX * 0.89 * S.radius, S.pos[1] - 0.25 * S.radius, S.pos[2] + AZ * 0.89 * S.radius]
export const TENDER_SCALE = 0.85
/** 靠好時船身中心離對接環多遠（船長 1.8，機頭 −Z） */
const NOSE = 0.92 * TENDER_SCALE
export const DOCKED: Out3 = [PORT[0] + AX * NOSE, PORT[1], PORT[2] + AZ * NOSE]
/** 引導員：泊位下方、靠相機這一側，不在船的航道上（船從上方進出） */
export const HAND: Out3 = [PORT[0] + AX * 0.9 + AZ * 0.5, PORT[1] - 1.05, PORT[2] + AZ * 0.9 - AX * 0.5]

/** 一趟的時間表（秒） */
export const BERTH_TIMES = { approach: 15, docked: 13, back: 4, depart: 12 } as const
export const BERTH_PERIOD = BERTH_TIMES.approach + BERTH_TIMES.docked + BERTH_TIMES.back + BERTH_TIMES.depart
export type BerthPhase = 'approach' | 'docked' | 'back' | 'depart'

const bez = (a: number, b: number, c: number, d: number, u: number) => {
  const v = 1 - u
  return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d
}
const OUT = 1.4
/** 進港：從遠處上方下來，繞到泊位正前方再慢慢貼上（不經過太空站，也不經過面板） */
const IN: readonly Out3[] = [
  [DOCKED[0] - 1, DOCKED[1] + 10, DOCKED[2] - 34],
  [DOCKED[0] - 2, DOCKED[1] + 5, DOCKED[2] - 6],
  [DOCKED[0] + AX * 1.9, DOCKED[1] + 0.9, DOCKED[2] + AZ * 1.9],
  DOCKED,
]
/** 離港：退出來、抬頭、往遠方飛走 */
const AWAY: readonly Out3[] = [
  [DOCKED[0] + AX * OUT, DOCKED[1], DOCKED[2] + AZ * OUT],
  [DOCKED[0] + AX * OUT, DOCKED[1] + 1.8, DOCKED[2] + AZ * OUT - 0.5],
  [DOCKED[0] - 1, DOCKED[1] + 7, DOCKED[2] - 22],
  [DOCKED[0] + 3, DOCKED[1] + 13, DOCKED[2] - 46],
]
const STATE = { phase: 'approach' as BerthPhase, u: 0, fade: 1 }

/** 補給艦在時間 t 的位置（世界）；回傳階段、階段內的進度與淡入淡出 */
export function berthAt(out: Out3, t: number): { phase: BerthPhase; u: number; fade: number } {
  // 起點錯開：第一次到訊號站時船多半正在進港
  let e = ((t % BERTH_PERIOD) + BERTH_PERIOD) % BERTH_PERIOD
  const T = BERTH_TIMES
  STATE.fade = Math.min(1, e / 1.5, (BERTH_PERIOD - e) / 2)
  if (e < T.approach) {
    STATE.phase = 'approach'
    const u = (STATE.u = e / T.approach)
    // 越靠近越慢，最後輕輕貼上
    const k = 1 - (1 - u) ** 2.2
    for (let i = 0; i < 3; i++) out[i] = bez(IN[0][i], IN[1][i], IN[2][i], IN[3][i], k)
    return STATE
  }
  e -= T.approach
  if (e < T.docked) {
    STATE.phase = 'docked'
    STATE.u = e / T.docked
    for (let i = 0; i < 3; i++) out[i] = DOCKED[i]
    return STATE
  }
  e -= T.docked
  if (e < T.back) {
    STATE.phase = 'back'
    const u = (STATE.u = e / T.back)
    const k = smooth(u) * OUT
    out[0] = DOCKED[0] + AX * k
    out[1] = DOCKED[1]
    out[2] = DOCKED[2] + AZ * k
    return STATE
  }
  STATE.phase = 'depart'
  const u = (STATE.u = (e - T.back) / T.depart)
  for (let i = 0; i < 3; i++) out[i] = bez(AWAY[0][i], AWAY[1][i], AWAY[2][i], AWAY[3][i], u * u)
  return STATE
}
