/**
 * 星系的空間配置與相機路徑（DESIGN.md §4.1 的定案）。純資料＋純函式，不依賴 three。
 *
 * 座標：+Y 朝上，航線沿 −Z 前進，每站左右錯開。單位隨意（天體半徑 1 單位 × radius）。
 * 要調位置改 BODY_ANCHORS／BEACONS；相機的停留姿勢由 stationPose() 依天體位置自動算，
 * 個別天體要特寫角度就給 pose。
 */
import type { BodyId } from '../content/schema'
import { experience, PLANETS } from '../content'
import type { Layout } from './layout'
import { catmullRom, clamp, lerp, smoothstep, v3, type Vec3 } from './math'

export interface BodyAnchor {
  pos: Vec3
  /** 天體元件以半徑 1 繪製，引擎乘上這個值 */
  radius: number
  /** 天體在畫面的哪一側（1 右、−1 左）；內容面板放另一側 */
  side: 1 | -1
  /** 沒有對應專案時的強調色（DESIGN.md §4.4） */
  accent?: string
  /** 自訂停留姿勢（桌機橫式）；不給就用 stationPose() */
  pose?: { cam: Vec3; look: Vec3 }
}

export const BODY_ANCHORS: Record<BodyId, BodyAnchor> = {
  launchpad: { pos: [0, -2.4, 0], radius: 3.2, side: 1 },
  homeworld: { pos: [8, 0, -40], radius: 6, side: 1 },
  // 'beacon' 每段經歷一顆（BEACONS）；這裡是第一顆的位置，給 useBodyAnchor('beacon') 用
  beacon: { pos: [-2, -1, -75], radius: 0.6, side: -1 },
  nebula: { pos: [0, 3, -190], radius: 16, side: 1 },
  'planet-cadasu-pro': { pos: [7, 0, -340], radius: 4.2, side: 1, accent: '#3DE8FF' },
  // MW-31：原本貼在主星背後（13, 3, −346），那一站主角被主星擋住。改到主星後面、航線左側，自己一站
  'planet-cadasu-saas': { pos: [-5, 2, -366], radius: 1.9, side: -1, accent: '#5B8CFF' },
  'planet-ghost': { pos: [-8, 1, -395], radius: 3.6, side: -1, accent: '#C9B8FF' },
  'planet-ceg-community': { pos: [8, -0.5, -445], radius: 3.6, side: 1, accent: '#FFB547' },
  'planet-shangliu': { pos: [-8, 0.5, -495], radius: 3.2, side: -1, accent: '#E8C98A' },
  // MW-12：Laushu、Virsody 排在上流之後，維持左右交錯；後面的天體整段往 −Z 推 100
  'planet-laushu': { pos: [8, -0.5, -545], radius: 3.4, side: 1, accent: '#FF8A7A' },
  'planet-virsody': { pos: [-8, 1, -595], radius: 3.2, side: -1, accent: '#B6F35A' },
  'planet-hypelink': { pos: [7.5, 1, -645], radius: 2.8, side: 1, accent: '#FF4FD8' },
  // MW-30：Window Seat 接在 HypeLink 之後（左右交錯）；後面的天體整段往 −Z 推 50
  'planet-window-seat': { pos: [-8, 0.5, -695], radius: 3, side: -1, accent: '#FFE45C' },
  'asteroid-belt': { pos: [0, -1, -762], radius: 14, side: 1 },
  'signal-station': { pos: [2.6, 0, -840], radius: 2.2, side: 1 },
}

/**
 * 航跡上的航標：每段經歷一顆（新的在前）。數量跟著 experience 走（MW-7 改：原本寫死 7，經歷已是 8 筆）；
 * 航跡的總長（z −75 … −141）不變，只是間距跟著縮，相機路徑與星雲的相對位置不受影響。
 */
export const BEACON_COUNT = Math.max(2, experience.length)
const BEACON_SPAN_Z = 66
const BEACON_SPAN_Y = 3.6
export const BEACONS: readonly Vec3[] = Array.from({ length: BEACON_COUNT }, (_, i): Vec3 => {
  const t = i / (BEACON_COUNT - 1)
  return [Math.sin(i * 0.9) * 5 - 2, t * BEACON_SPAN_Y - 1, -75 - t * BEACON_SPAN_Z]
})

/** 訊號站模型的朝向（弧度）：泊位朝畫面內側（面板與太空站之間的空位），整艘船都看得到。固定不轉，補給艦才靠得上去（src/life/scene/berth.ts） */
export const SIGNAL_YAW = -1.13

/** 訊號站背後的遠方恆星（也是主光源的方向） */
export const FAR_STAR: Vec3 = [-22, 14, -1050]
/** 星空圓筒的範圍 */
export const STAR_TUBE = { zNear: 80, zFar: -1130, rMin: 26, rMax: 220 }

/** 天體的強調色：有對應專案用專案的，否則用上表，再否則用所在區域的 */
export function bodyAccent(bodyId: BodyId, fallback: string): string {
  const project = PLANETS.find((p) => p.body === bodyId)
  return project?.accent ?? BODY_ANCHORS[bodyId].accent ?? fallback
}

// ───────────────────────── 相機路徑 ─────────────────────────

export interface CameraKey {
  at: number
  cam: Vec3
  look: Vec3
  /** 'stop'：到這裡速度歸零（停留點）；'pass'：等速通過（航標） */
  mode: 'stop' | 'pass'
  /** 從上一個 key 飛到這個 key 的側傾（度，正＝往右傾） */
  bank?: number
}

export interface CameraPose {
  cam: Vec3
  look: Vec3
  /** 弧度 */
  roll: number
}

/** 停在天體面前的姿勢。橫式：天體在 side 那一側；直式：天體在上半部 */
export function stationPose(a: BodyAnchor, portrait: boolean): { cam: Vec3; look: Vec3 } {
  const r = a.radius
  if (portrait) {
    const cam: Vec3 = [a.pos[0], a.pos[1] - r * 1.5, a.pos[2] + r * 7.5]
    return { cam, look: [cam[0], cam[1], a.pos[2]] }
  }
  if (a.pose) return a.pose
  const cam: Vec3 = [a.pos[0] - a.side * r * 2, a.pos[1] + r * 0.3, a.pos[2] + r * 4.2]
  return { cam, look: [cam[0], cam[1] - r * 0.2, a.pos[2]] }
}

/**
 * 直式航跡的構圖參數（MW-13）：內容面板是底部抽屜，3D 只剩上半部，
 * 所以相機拉高、往下俯視，沿航跡「往前飛」：目前的航標落在畫面上方約 1/4 處（NDC y ≈ 0.47），後面幾顆往地平線排上去。
 */
export const TRAIL_PORTRAIT = {
  /** 相機在目前航標後方多遠、上方多高 */
  back: 13,
  up: 2.2,
  /** 俯角（度）：地平線因此落在頂列下緣附近 */
  pitch: 22,
  /** 相機往下一顆航標的 x 偏多少（0–1）：左右擺動的航跡才不會跑出窄畫面 */
  lead: 0.25,
  /** 視線再往下一顆偏多少：目前這顆與下一顆左右對稱地落在畫面兩側 */
  aim: 0.4,
} as const

/** 相機經過第 i 顆航標時的姿勢 */
export function trailPose(i: number, portrait: boolean): { cam: Vec3; look: Vec3 } {
  const b = BEACONS[i]
  if (!portrait) {
    // 相機固定在航標的同一側：航標才會一直落在 BODY_ANCHORS.beacon.side 那一側、不被另一側的面板擋住（MW-7 改；原本左右交替）
    const side = -BODY_ANCHORS.beacon.side
    return { cam: [b[0] + side * 2.4, b[1] + 0.9, b[2] + 8.5], look: [b[0], b[1] + 0.2, b[2] - 9] }
  }
  const P = TRAIL_PORTRAIT
  const next = BEACONS[Math.min(i + 1, BEACONS.length - 1)]
  const dx = next[0] - b[0]
  const cam: Vec3 = [b[0] + dx * P.lead, b[1] + P.up, b[2] + P.back]
  const reach = 20
  return { cam, look: [b[0] + dx * P.aim, cam[1] - Math.tan((P.pitch * Math.PI) / 180) * reach, cam[2] - reach] }
}

/** 停留期間的微幅漂移（讓「停」的時候畫面也還在動） */
const drift = (p: { cam: Vec3; look: Vec3 }, a: BodyAnchor, portrait: boolean): { cam: Vec3; look: Vec3 } => ({
  cam: v3.add(p.cam, [portrait ? a.radius * 0.25 : a.side * a.radius * 0.5, a.radius * 0.12, -a.radius * 0.45]),
  look: p.look,
})

/** 依版面把每個停留點排到航程上，產生相機的 key（at 嚴格遞增） */
export function buildCameraKeys(layout: Layout, portrait = false): CameraKey[] {
  const keys: CameraKey[] = []
  const push = (k: CameraKey) => {
    const prev = keys[keys.length - 1]
    if (prev && k.at <= prev.at + 0.5) return // 這一段沒有捲動長度（例：最後一區沒有釘住範圍）
    keys.push(k)
  }
  const sector = (id: string) => layout.sectors.find((s) => s.id === id)
  const x = (n: number) => (portrait ? n * 0.25 : n)

  const launch = sector('launch')
  if (launch) {
    push({ at: 0, cam: [0, 0.5, 8.5], look: [0, 0.3, 0], mode: 'stop' })
  }

  const origin = sector('origin')
  if (origin) {
    const a = BODY_ANCHORS.homeworld
    const p = stationPose(a, portrait)
    push({ at: origin.pinStartVh, ...p, mode: 'stop' })
    // 繞母星小半圈
    push({
      at: origin.pinEndVh,
      cam: v3.add(p.cam, portrait ? [2, 1, -6] : [-3, 2.5, -13]),
      look: v3.add(p.look, portrait ? [0, 0, 0] : [3, 0, 0]),
      mode: 'stop',
    })
  }

  const trail = sector('trail')
  if (origin && trail && portrait) {
    // 直式：母星在航線正上方，直接飛過去會穿進星球裡（MW-31）；從左下方繞開，讓它從右上角掠過
    push({ at: lerp(origin.pinEndVh, trail.pinStartVh, 0.55), cam: [-4, -5.5, -36], look: [-1, -2.5, -70], mode: 'pass' })
  }
  if (trail) {
    BEACONS.forEach((_, i) => {
      const t = i / (BEACONS.length - 1)
      push({
        at: lerp(trail.pinStartVh, trail.pinEndVh, t),
        ...trailPose(i, portrait),
        mode: 'pass',
        bank: i === 0 && !portrait ? -6 : 0,
      })
    })
  }

  const constellation = sector('constellation')
  if (constellation) {
    const n = BODY_ANCHORS.nebula.pos
    push({ at: constellation.pinStartVh, cam: [x(-1.5), n[1], n[2] + 30], look: n, mode: 'stop' })
    push({ at: constellation.pinEndVh, cam: [x(2.5), n[1] + 1, n[2] + 23], look: n, mode: 'stop' })
  }

  const works = sector('works')
  if (works && works.warpEndVh !== undefined) {
    const n = BODY_ANCHORS.nebula.pos
    const first = BODY_ANCHORS[works.def.bodies[0]]
    // 曲速：把一大段距離壓縮掉
    push({ at: works.startVh, cam: [0, n[1], n[2] + 12], look: [0, n[1] - 1, n[2] - 200], mode: 'stop' })
    push({
      at: works.warpEndVh,
      cam: [0, 1.5, first.pos[2] + 46],
      look: [x(first.pos[0] * 0.5), 0.5, first.pos[2]],
      mode: 'stop',
    })
    works.stations.forEach((st, k) => {
      if (!st.bodyId) return
      const a = BODY_ANCHORS[st.bodyId]
      const p = stationPose(a, portrait)
      const prev = k > 0 ? BODY_ANCHORS[works.def.bodies[k - 1]] : null
      const dir = prev ? Math.sign(a.pos[0] - prev.pos[0]) : 0
      push({ at: st.fromVh + 5, ...p, mode: 'stop', bank: portrait ? 0 : dir * 8 })
      push({ at: st.toVh + 4, ...drift(p, a, portrait), mode: 'stop' })
    })
  }

  const belt = sector('belt')
  if (belt) {
    const c = BODY_ANCHORS['asteroid-belt'].pos
    push({ at: belt.pinStartVh, cam: [x(-2), 1.6, c[2] + 26], look: [0, c[1], c[2]], mode: 'stop' })
    push({ at: belt.pinEndVh, cam: [x(2), 1, c[2] + 18], look: [0, c[1], c[2] - 4], mode: 'stop' })
  }

  const signal = sector('signal')
  if (signal) {
    const a = BODY_ANCHORS['signal-station']
    const p = stationPose(a, portrait)
    push({ at: signal.pinStartVh, ...p, mode: 'stop' })
    push({ at: signal.pinEndVh, ...drift(p, a, portrait), mode: 'stop' })
  }

  return keys
}

/** 段內的時間曲線：依兩端是停還是通過 */
function segmentEase(t: number, from: CameraKey['mode'], to: CameraKey['mode']): number {
  if (from === 'pass' && to === 'pass') return t
  if (from === 'stop' && to === 'pass') return t * t * (2 - t)
  if (from === 'pass' && to === 'stop') return 1 - (1 - t) * (1 - t) * (1 + t)
  return smoothstep(t)
}

/** 取航程位置 s（vh）的相機姿勢 */
export function sampleCamera(keys: readonly CameraKey[], s: number): CameraPose {
  if (keys.length === 0) return { cam: [0, 0, 8], look: [0, 0, 0], roll: 0 }
  if (s <= keys[0].at) return { cam: keys[0].cam, look: keys[0].look, roll: 0 }
  const lastKey = keys[keys.length - 1]
  if (s >= lastKey.at) return { cam: lastKey.cam, look: lastKey.look, roll: 0 }

  let i = 0
  while (i < keys.length - 2 && s >= keys[i + 1].at) i++
  const k1 = keys[i]
  const k2 = keys[i + 1]
  const k0 = keys[Math.max(0, i - 1)]
  const k3 = keys[Math.min(keys.length - 1, i + 2)]
  const raw = clamp((s - k1.at) / (k2.at - k1.at))
  const t = segmentEase(raw, k1.mode, k2.mode)
  return {
    cam: catmullRom(k0.cam, k1.cam, k2.cam, k3.cam, t),
    look: v3.lerp(k1.look, k2.look, t),
    roll: ((k2.bank ?? 0) * Math.PI * Math.sin(Math.PI * t)) / 180,
  }
}
