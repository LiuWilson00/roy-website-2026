/**
 * MW-7 幾個區域共用的小工具（origin／trail／constellation 都從這裡 import）。
 * 不含 three：可以放在首屏。
 */
import { useEffect, useState } from 'react'
import type { SectorId } from '../../content'
import { voyage } from '../../engine'

const MOBILE_QUERY = '(max-width: 899px)'

/** 是不是手機版面（< md，900px） */
export function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches)
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const on = () => setMobile(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return mobile
}

/** 這一區「釘住」那段捲動的進度 0–1（舞台停在畫面上的那段） */
export function pinProgress(id: SectorId): number {
  const { layout, s } = voyage.state
  const sector = layout.sectors.find((x) => x.id === id)
  if (!sector) return 0
  const span = sector.pinEndVh - sector.pinStartVh
  if (span <= 0) return 0
  return Math.min(1, Math.max(0, (s - sector.pinStartVh) / span))
}

/**
 * 把釘住那段捲動切成 steps 格，回傳目前在第幾格（變了才 re-render）。
 * - 'floor'：等分成 steps 段（內容分頁用）
 * - 'round'：steps 個點均勻排在 0–1 上，取最近的（航標用：相機經過第 i 顆時就是 i）
 */
export function usePinStep(id: SectorId, steps: number, mode: 'floor' | 'round' = 'floor'): number {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const read = () => {
      const p = pinProgress(id)
      const next = steps <= 1 ? 0 : mode === 'round' ? Math.round(p * (steps - 1)) : Math.min(steps - 1, Math.floor(p * steps))
      setStep((prev) => (prev === next ? prev : next))
    }
    read()
    return voyage.onFrame(read)
  }, [id, steps, mode])
  return step
}

/**
 * 捲動決定的項目＋使用者手動點選的覆蓋：手動選了就用手動的，捲動換格時回到跟著捲動。
 */
export function useManualOverride(scrollIndex: number): [number | null, (i: number | null) => void] {
  const [manual, setManual] = useState<{ at: number; index: number } | null>(null)
  const value = manual && manual.at === scrollIndex ? manual.index : null
  const set = (i: number | null) => setManual(i === null ? null : { at: scrollIndex, index: i })
  return [value, set]
}

/** 微型的外部狀態（Dom ↔ Scene）：值走訂閱，Scene 在 useFrame 裡直接讀 `.value` */
export function createStore<T>(initial: T) {
  const listeners = new Set<(v: T) => void>()
  const store = {
    value: initial,
    set(v: T) {
      if (Object.is(store.value, v)) return
      store.value = v
      listeners.forEach((l) => l(v))
    },
    subscribe(cb: (v: T) => void) {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
  }
  return store
}
