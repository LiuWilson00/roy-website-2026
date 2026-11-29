/**
 * 居民行為的純函式（LIFE.md §2）：位置是 (時間, 種子) 的函式，跟捲動無關。不 import three、不配置物件
 * （結果寫進呼叫的人給的 out）。每個都有單元測試（../scene.test.ts）。
 */

/** 可寫入的三維向量（呼叫的人預先配置） */
export type Out3 = [number, number, number]

const TAU = Math.PI * 2
// 回傳值重用同一個物件（每幀呼叫，不配置記憶體）：拿到就讀，不要留著
const PING: { u: number; dir: 1 | -1 } = { u: 0, dir: 1 }
const RISE = { y: 0, fade: 0 }
const HOP = { from: 0, to: 0, u: 0 }
const fract = (v: number) => v - Math.floor(v)

/** 0…1 的雜湊：同一個 (seed, n) 永遠同一個值 */
export const hash = (seed: number, n = 0): number => fract(Math.sin(seed * 127.1 + n * 311.7) * 43758.5453)

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t
export const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

/**
 * orbit：繞一個中心的圓軌道。軌道面先繞 X 傾 tiltX、再繞 Z 傾 tiltZ（跟天體元件的 rotation=[x,0,z] 同一種寫法）。
 * angle 是弧度；回傳的點到中心的距離恆為 radius。
 */
export function orbit(out: Out3, cx: number, cy: number, cz: number, radius: number, tiltX: number, tiltZ: number, angle: number): Out3 {
  const x = Math.cos(angle) * radius
  const z = Math.sin(angle) * radius
  // 繞 X
  const y1 = -z * Math.sin(tiltX)
  const z1 = z * Math.cos(tiltX)
  // 繞 Z
  out[0] = cx + x * Math.cos(tiltZ) - y1 * Math.sin(tiltZ)
  out[1] = cy + x * Math.sin(tiltZ) + y1 * Math.cos(tiltZ)
  out[2] = cz + z1
  return out
}

/** shuttle：0…1…0 的來回（兩端緩進緩出）。回傳 { u: 位置 0…1, dir: 1 去程／−1 回程 } 寫進 out[0]、out[1] */
export function pingPong(t: number, period: number, phase = 0): { u: number; dir: 1 | -1 } {
  const p = fract(t / period + phase) * 2
  PING.u = p < 1 ? smooth(p) : smooth(2 - p)
  PING.dir = p < 1 ? 1 : -1
  return PING
}

/** drift（星鯨）：8 字。半寬 a（X）、半深 b（Z）、上下起伏 bob。一圈 period 秒 */
export function figure8(out: Out3, cx: number, cy: number, cz: number, a: number, b: number, bob: number, angle: number): Out3 {
  out[0] = cx + Math.sin(angle) * a
  out[1] = cy + Math.sin(angle * 2 + 1) * bob
  out[2] = cz + Math.sin(angle * 2) * b
  return out
}

/**
 * drift（水母）：往上漂，到頂從底下回來。回傳高度偏移（−range/2 … range/2）；fade 是兩端的淡出（0…1）。
 */
export function rise(t: number, speed: number, range: number, phase: number): { y: number; fade: number } {
  const u = fract((t * speed) / range + phase)
  RISE.y = (u - 0.5) * range
  RISE.fade = Math.min(1, Math.min(u, 1 - u) / 0.12)
  return RISE
}

/** patrol：在中心附近繞小橢圓（補給艦、拖車） */
export function patrol(out: Out3, cx: number, cy: number, cz: number, rx: number, rz: number, angle: number): Out3 {
  out[0] = cx + Math.cos(angle) * rx
  out[1] = cy + Math.sin(angle * 2) * 0.08
  out[2] = cz + Math.sin(angle) * rz
  return out
}

/**
 * hop（節點信使）：在 nodes 個節點之間跳。每一拍 = 停 dwell 秒＋跳 0.25 秒。
 * 回傳目前在哪兩個節點之間（from → to）與進度 u（停著的時候 u＝0）。
 */
export function hop(seed: number, t: number, nodes: number, rush = 1): { from: number; to: number; u: number } {
  const dwell = (0.6 + hash(seed, 1) * 0.8) / rush
  const jump = 0.25
  const beat = dwell + jump
  const k = Math.floor(t / beat + hash(seed, 2) * 7)
  const local = fract(t / beat + hash(seed, 2) * 7) * beat
  const node = (i: number) => Math.floor(hash(seed, 10 + i) * nodes) % nodes
  HOP.from = node(k)
  HOP.to = node(k + 1)
  HOP.u = local < dwell ? 0 : smooth((local - dwell) / jump)
  return HOP
}

/** flicker（幽靈光點）：忽明忽暗，0.15…1 */
export const flicker = (seed: number, t: number): number =>
  0.15 + 0.85 * smooth(0.5 + 0.5 * Math.sin(t * (0.7 + hash(seed, 3) * 0.9) + hash(seed, 4) * TAU) * Math.sin(t * 0.23 + seed))

/** 被點到的那 0.8 秒：彈出去再回來的衰減震盪（ease.spring 的味道），頭尾都是 0。u 是 0…1 的進度 */
export function pokeBump(u: number): number {
  if (u <= 0 || u >= 1) return 0
  return Math.exp(-u * 4) * Math.sin(u * Math.PI * 5) * (1 - u)
}

/** 0…1 的 ease-out（被點到時轉一圈用） */
export const easeOut = (u: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3)

/**
 * MW-25 招牌細節的節拍：每 period 秒有 on 秒是「開」的。回傳開的那段的進度 0…1，其餘時間回 −1（每個 seed 的相位不同）。
 */
export function duty(t: number, seed: number, period: number, on: number): number {
  const local = (t + hash(seed, 9) * period) % period
  return local < on ? local / on : -1
}
