/**
 * 彩蛋偵測器（MW-23，LIFE.md §5.1）：全部是純函式／小狀態機，不碰 DOM、不碰 store，好測。
 * Dom.tsx 把事件（鍵盤、bus、voyage）餵進來，回 true 就是「找到了」。
 * 原則：只旁聽，不改變正常操作的結果（不 preventDefault、不攔方向鍵）。
 */
import { CREATURE_KINDS, PLANET_LOCAL_KINDS } from '../catalog'
import type { LifeEvent, LifeProgress } from '../types'

export const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'] as const

/** ↑↑↓↓←→←→BA：回一個吃按鍵的函式，序列完成那一下回 true */
export function konamiDetector(): (key: string) => boolean {
  let i = 0
  return (key) => {
    const k = key.length === 1 ? key.toLowerCase() : key
    if (k === KONAMI[i]) i++
    // 打錯：如果這一鍵剛好是開頭（↑），從 1 開始；「↑↑↑↓↓…」也要算
    else if (k === 'ArrowUp') i = i === 2 ? 2 : 1
    else i = 0
    if (i === KONAMI.length) {
      i = 0
      return true
    }
    return false
  }
}

/** 在 windowMs 內點滿 n 下（每下都從第一下算起的視窗）。連點字標 7 下（2 秒內） */
export function tapCounter(n: number, windowMs: number): (now: number) => boolean {
  let taps: number[] = []
  return (now) => {
    taps = taps.filter((t) => now - t < windowMs)
    taps.push(now)
    if (taps.length >= n) {
      taps = []
      return true
    }
    return false
  }
}

/** 在 windowMs 內連續 n 次（每下之間 < gapMs）。訊號站到底後的 3 次往下 */
export function burstCounter(n: number, windowMs: number): { hit: (now: number) => boolean; reset: () => void } {
  let first = 0
  let count = 0
  return {
    hit(now) {
      if (!count || now - first > windowMs) {
        first = now
        count = 0
      }
      count++
      if (count >= n) {
        count = 0
        return true
      }
      return false
    },
    reset() {
      count = 0
    },
  }
}

/** 名字比對（不分大小寫、去空白） */
export const nameIs = (name: string, target: string): boolean => name.trim().toUpperCase() === target.toUpperCase()

/** 深夜：當地時間 00:00–04:59 */
export const isNight = (hour: number): boolean => hour >= 0 && hour < 5

/** `?life-hour=<0–23>` 覆寫；不合法就回 null */
export function hourOverride(search: string): number | null {
  const raw = new URLSearchParams(search).get('life-hour')
  if (raw === null || raw === '') return null
  const h = Number(raw)
  return Number.isInteger(h) && h >= 0 && h <= 23 ? h : null
}

/** 進度裡遇過的居民夠不夠「找齊」 */
export const hasAllCreatures = (met: LifeProgress['met']): boolean => CREATURE_KINDS.every((k) => met[k])
export const hasAllLocals = (met: LifeProgress['met']): boolean => PLANET_LOCAL_KINDS.every((k) => met[k])

/**
 * 敲哪些天體算 planet-knock：九顆作品星球＋母星（MW-24；MW-30 加 Window Seat）。
 * 目前這一站的作品星球整顆被「開案例」的鎖定環蓋住（點第一下就開案例），手機到站後則被卡片蓋住——
 * 實際敲得到的是母星、遠處的鄰近星球、與飛近途中的星球。
 */
export const isKnockTarget = (body: string): boolean => body.startsWith('planet-') || body === 'homeworld'

/**
 * bus 事件 → 直接對應到哪個彩蛋（不需要累積狀態的那些）。
 * 不在這裡的：all-creatures／all-locals（看 store 的 met）、konami／hidden-lane／full-voyage／night-sky（看 DOM／航程）。
 */
export function eggOfEvent(e: LifeEvent): import('../types').EggId | null {
  switch (e.type) {
    case 'hangar:spin':
      return e.turns >= 3 ? 'dizzy' : null
    case 'body:knock':
      return e.count >= 7 && isKnockTarget(e.body) ? 'planet-knock' : null
    case 'resident:hold':
      return e.kind === 'whale' && e.ms >= 3000 ? 'whale-song' : null
    case 'encounter:end':
      return e.encounter === 'flash' && e.answered ? 'wave-back' : null
    case 'pip:follow':
      return e.stations >= 3 ? 'pip-friend' : null
    case 'iris:wake':
      return e.sleptMs >= 40000 ? 'lullaby' : null
    case 'iris:change':
      if (nameIs(e.appearance.name, 'ROY')) return 'captain-name'
      if (nameIs(e.appearance.name, 'SUDO')) return 'console'
      return null
    default:
      return null
  }
}

/**
 * 全程航行：同一次造訪每一站都到過，最後停在最後一站。
 * visit(index) 回 true＝這一下完成了。total 可以變（版面重算），以最新的為準。
 */
export function voyageTracker(): { visit: (index: number, total: number) => boolean; count: () => number } {
  const seen = new Set<number>()
  return {
    visit(index, total) {
      if (index < 0 || total <= 0) return false
      seen.add(index)
      if (index !== total - 1) return false
      for (let i = 0; i < total; i++) if (!seen.has(i)) return false
      return true
    },
    count: () => seen.size,
  }
}

/** 一個彩蛋通知的佇列：同時來兩個就排隊（純資料，計時由呼叫的人做） */
export function createQueue<T>(): { push: (item: T) => boolean; shift: () => T | undefined; peek: () => T | undefined; size: () => number } {
  const items: T[] = []
  return {
    /** 回 true＝佇列原本是空的（呼叫的人要開始顯示） */
    push(item) {
      items.push(item)
      return items.length === 1
    },
    shift() {
      items.shift()
      return items[0]
    },
    peek: () => items[0],
    size: () => items.length,
  }
}
