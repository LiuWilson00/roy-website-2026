/**
 * 數量與降級（LIFE.md §2.8）。純函式，不 import three。
 */
import { getResident } from '../catalog'
import type { ResidentKind, Tier } from '../types'

export type LiveTier = Exclude<Tier, 'static'>

/** 加總後再套的總上限（同時在畫面附近的） */
export const TOTAL_CAP: Record<'far' | 'mid', Record<LiveTier, number>> = {
  // MW-25：遠景 14／7／4 → 22／11／5（船隊）；中景 10／6／3 → 16／9／3
  far: { high: 22, mid: 11, low: 5 },
  mid: { high: 16, mid: 9, low: 3 },
}

/** 螢游群每群幾顆 */
export const SWARM_POINTS: Record<LiveTier, number> = { high: 220, mid: 120, low: 60 }

/** 近景事件：哪個 tier 有哪些 */
export const ENCOUNTERS: Record<LiveTier, readonly ('flash' | 'overtake' | 'formation')[]> = {
  high: ['flash', 'overtake', 'formation'],
  mid: ['flash', 'overtake'],
  low: [],
}

/** 某一種居民在這個 tier 最多幾隻。觸控裝置再 ×0.6、取整、至少 1（本來是 0 的還是 0） */
export function residentCount(kind: ResidentKind, tier: Tier, touch: boolean): number {
  if (tier === 'static') return 0
  const base = getResident(kind).count[tier]
  if (base <= 0) return 0
  return touch ? Math.max(1, Math.round(base * 0.6)) : base
}

/**
 * 套總上限：照順序分配，超過的從後面砍（清單請把重要的排前面）。
 * 回傳每一種實際幾隻（同順序）。
 */
export function allocate(wants: readonly number[], cap: number): number[] {
  let left = Math.max(0, cap)
  return wants.map((n) => {
    const take = Math.min(Math.max(0, n), left)
    left -= take
    return take
  })
}

/* ───────────────────────── 近景事件的時機 ───────────────────────── */

/** 時機（LIFE.md §2.4，必須） */
export const ENCOUNTER_RULES = {
  /** 兩次事件至少隔多久（秒） */
  gap: 25,
  /** 到站後幾秒內不開始 */
  arriveQuiet: 2.5,
  /** 到站後閒置多久可以開始 */
  idle: 6,
  /** 換場時的機率（第一次離開 origin 保證發生） */
  chance: 0.35,
} as const

export interface StartInput {
  hasStation: boolean
  sinceArrive: number
  /** 曲速、跳站、覆蓋層開著 */
  blocked: boolean
  sinceLast: number
  doneThisSector: boolean
}

/** 現在可不可以開始一個近景事件（純函式，有測試） */
export function canStartEncounter(i: StartInput): boolean {
  if (i.blocked || i.doneThisSector || i.sinceLast < ENCOUNTER_RULES.gap) return false
  return !i.hasStation || i.sinceArrive >= ENCOUNTER_RULES.idle
}
