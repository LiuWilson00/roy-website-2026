/**
 * 捲動版面：把每一區的高度（vh）換成「航程」上的範圍、停留點與站。純函式，不碰 DOM。
 *
 * 單位一律是 vh（1 = 視窗高的 1%）。航程位置 s = scrollY / (視窗高 / 100)，範圍 0 … maxVh。
 *
 * 每一區的 DOM 是 <section 高度 heightVh> 包一個 sticky 的 100svh 舞台，所以：
 * - 釘住（pin）的範圍 = [topVh, topVh + heightVh − 100]：舞台停在畫面上，內容在這段進場、可互動
 * - 這一區的範圍 [startVh, endVh] 以「畫面中線」切：相鄰兩區各分一半的換場捲動
 */
import type { BodyId, SectorId } from '../content/schema'
import { SECTORS, WORKS_PLANET_VH, WORKS_WARP_VH, type SectorDef } from '../content/voyage'
import { clamp } from './math'

/** 手機（< md）每區的捲動長度是桌機的幾倍（DESIGN.md §9.2） */
export const MOBILE_SCROLL_SCALE = 0.7
/**
 * 手機不縮短的區域（MW-13）：航跡要在釘住的那段飛過 8 顆航標，縮成 0.7 倍每顆只剩 8vh，來不及讀。
 */
export const MOBILE_FULL_LENGTH: readonly SectorId[] = ['trail']
/** 舞台高度 */
export const STAGE_VH = 100
/** 站的「在場」範圍比釘住範圍前後多出多少 vh（內容提早進場、晚一點退場） */
export const PRESENCE_LEAD_VH = 20
/** 作品星球：一顆的捲動裡，前多少比例是飛近 */
export const PLANET_APPROACH = 0.4

export interface Station {
  /** 區域 id，或作品星球的 BodyId（例 'planet-ghost'） */
  key: string
  sectorId: SectorId
  /** 全部站裡的順序 */
  index: number
  bodyId?: BodyId
  /** 吸附／跳站的位置 */
  atVh: number
  /** 在場範圍：s 在這之間，這一站的內容是進場狀態 */
  fromVh: number
  toVh: number
}

export interface SectorLayout {
  id: SectorId
  index: number
  def: SectorDef
  topVh: number
  heightVh: number
  startVh: number
  endVh: number
  pinStartVh: number
  pinEndVh: number
  /** 作品區才有：曲速結束的位置 */
  warpEndVh?: number
  stations: Station[]
}

export interface Layout {
  totalVh: number
  /** 最大的 s（= totalVh − 100） */
  maxVh: number
  sectors: SectorLayout[]
  stations: Station[]
}

const worksDef = SECTORS.find((s) => s.id === 'works')

/** 每一區計畫中的高度（vh）。scale：桌機 1、手機 MOBILE_SCROLL_SCALE */
export function planHeights(scale = 1): number[] {
  return SECTORS.map((def) => {
    const base =
      def.id === 'works' ? WORKS_WARP_VH + def.bodies.length * WORKS_PLANET_VH : def.scrollVh
    const k = scale < 1 && MOBILE_FULL_LENGTH.includes(def.id) ? 1 : scale
    return Math.max(STAGE_VH, Math.round(base * k))
  })
}

/**
 * 由每一區實際的高度（vh）算出版面。heights 的順序＝SECTORS 的順序。
 * static tier 的區域高度由內容決定，引擎量 DOM 後一樣丟進來。
 */
export function buildLayout(heights: readonly number[] = planHeights()): Layout {
  const tops: number[] = []
  let acc = 0
  for (const h of heights) {
    tops.push(acc)
    acc += h
  }
  const totalVh = acc
  const maxVh = Math.max(0, totalVh - STAGE_VH)
  const half = STAGE_VH / 2
  const stations: Station[] = []

  const sectors = SECTORS.map((def, index): SectorLayout => {
    const topVh = tops[index]
    const heightVh = heights[index]
    const last = index === SECTORS.length - 1
    const startVh = index === 0 ? 0 : clamp(topVh - half, 0, maxVh)
    const endVh = last ? maxVh : clamp(topVh + heightVh - half, 0, maxVh)
    const pinStartVh = clamp(topVh, 0, maxVh)
    const pinEndVh = clamp(topVh + heightVh - STAGE_VH, pinStartVh, maxVh)
    const sector: SectorLayout = { id: def.id, index, def, topVh, heightVh, startVh, endVh, pinStartVh, pinEndVh, stations: [] }

    if (def.id === 'works' && def.bodies.length > 0) {
      const planned = WORKS_WARP_VH + def.bodies.length * WORKS_PLANET_VH
      // 星球段落排在「舞台還釘著」的範圍內（到 pinEndVh 為止）：排到 endVh 的話最後一顆的停留點
      // 會落在舞台已經開始捲走的地方，手機（捲動長度 ×0.7）整張卡會被推出畫面上緣
      const span = pinEndVh - startVh
      const warpLen = (span * WORKS_WARP_VH) / planned
      const planetLen = (span * WORKS_PLANET_VH) / planned
      sector.warpEndVh = startVh + warpLen
      def.bodies.forEach((bodyId, k) => {
        const segStart = startVh + warpLen + k * planetLen
        sector.stations.push({
          key: bodyId,
          sectorId: def.id,
          index: 0,
          bodyId,
          atVh: segStart + planetLen * 0.55,
          fromVh: segStart + planetLen * (PLANET_APPROACH - 0.05),
          toVh: segStart + planetLen * 0.92,
        })
      })
    } else {
      sector.stations.push({
        key: def.id,
        sectorId: def.id,
        index: 0,
        bodyId: def.bodies[0],
        atVh: pinStartVh,
        fromVh: index === 0 ? -Infinity : pinStartVh - PRESENCE_LEAD_VH,
        toVh: last ? Infinity : pinEndVh + PRESENCE_LEAD_VH,
      })
    }
    for (const st of sector.stations) {
      st.index = stations.length
      stations.push(st)
    }
    return sector
  })

  return { totalVh, maxVh, sectors, stations }
}

/** s 落在哪一區 */
export function sectorIndexAt(layout: Layout, s: number): number {
  const { sectors } = layout
  for (let i = sectors.length - 1; i >= 0; i--) {
    if (s >= sectors[i].startVh) return i
  }
  return 0
}

/** 這一區的進度 0–1 */
export function sectorProgressAt(sector: SectorLayout, s: number): number {
  const span = sector.endVh - sector.startVh
  if (span <= 0) return s >= sector.endVh ? 1 : 0
  return clamp((s - sector.startVh) / span)
}

/** s 目前「在場」的站（沒有＝正在換場） */
export function stationAt(layout: Layout, s: number): Station | null {
  for (const st of layout.stations) {
    if (s >= st.fromVh && s <= st.toVh) return st
  }
  return null
}

/** 離 s 最近的站 */
export function nearestStation(layout: Layout, s: number): Station {
  let best = layout.stations[0]
  for (const st of layout.stations) {
    if (Math.abs(st.atVh - s) < Math.abs(best.atVh - s)) best = st
  }
  return best
}

/** 曲速那一段走了多少（0–1）；不在曲速裡是 0 或 1 */
export function warpProgressAt(layout: Layout, s: number): number {
  const works = layout.sectors.find((x) => x.id === 'works')
  if (!works || works.warpEndVh === undefined || works.warpEndVh <= works.startVh) return 0
  return clamp((s - works.startVh) / (works.warpEndVh - works.startVh))
}

/** 曲速強度 0→1→0（只在作品區開頭那一段） */
export function warpAt(layout: Layout, s: number): number {
  const t = warpProgressAt(layout, s)
  if (t <= 0 || t >= 1) return 0
  return Math.sin(Math.PI * t) ** 1.5
}

/** 作品星球 BodyId ↔ 深連結用的短名（沒有對應專案時，去掉 'planet-' 前綴） */
export const bodySlug = (bodyId: string): string => bodyId.replace(/^planet-/, '')

export const WORKS_BODIES: readonly BodyId[] = worksDef?.bodies ?? []
