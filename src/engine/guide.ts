/**
 * 導引探測器 IRIS 的行為狀態（DESIGN.md §4.6）。3D 的 IRIS（scene/Guide.tsx）與 HUD 的對話泡泡都讀這裡。
 * 區域用 `guide.focus()`／`guide.say()`。
 */
import type { BodyId, Localized } from '../content/schema'
import type { GuideClip } from '../content/voyage'
import type { Vec3 } from './math'

/** clip 名稱＋程式控制的 sleep */
export type GuideMode = GuideClip | 'sleep'
export type GuideTarget = BodyId | Vec3 | null

export interface GuideLine {
  /** 每句一個新 id（同一句再說一次也會重播） */
  id: number
  text: string | Localized
  /** 顯示多久（ms） */
  duration: number
}

const state = {
  mode: 'idle' as GuideMode,
  /** IRIS 正在看的東西：天體 id 或世界座標；null＝看前進方向 */
  focus: null as GuideTarget,
  line: null as GuideLine | null,
  /** 台詞開關（存 localStorage） */
  muted: false,
}

try {
  state.muted = localStorage.getItem('guide-muted') === '1'
} catch {
  /* 無痕模式 */
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
let lineId = 0
let timer = 0

export const guide = {
  state,
  subscribe(cb: () => void) {
    listeners.add(cb)
    return () => {
      listeners.delete(cb)
    }
  },
  /** 叫 IRIS 看某個東西（hover／focus 互動物件時）；傳 null 取消 */
  focus(target: GuideTarget) {
    if (state.focus === target) return
    state.focus = target
    emit()
  },
  /** 說一句（≤ 24 字）。3 秒後消失 */
  say(text: string | Localized, opts: { duration?: number } = {}) {
    if (state.muted) return
    const duration = opts.duration ?? 3000
    state.line = { id: ++lineId, text, duration }
    emit()
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      state.line = null
      emit()
    }, duration)
  },
  setMuted(muted: boolean) {
    state.muted = muted
    try {
      if (muted) localStorage.setItem('guide-muted', '1')
      else localStorage.removeItem('guide-muted')
    } catch {
      /* 無痕模式 */
    }
    if (muted) state.line = null
    emit()
  },
  /** 引擎內部：狀態機算出的模式 */
  setMode(mode: GuideMode) {
    if (state.mode === mode) return
    state.mode = mode
    emit()
  },
}
