/**
 * 居民的 3D（src/life/scene）與 DOM（./Dom.tsx）之間的橋。不 import three、不 import React。
 * 3D 每幀把居民的螢幕座標寫進 Anchor（可變物件），DOM 在 onFrame 裡直接改 style——不進 React state；
 * 只有「hover 的居民換了」「最近的可點居民換了」「台詞換了」才通知 React。
 */
import type { Localized, ResidentKind } from '../types'

/** 居民在螢幕上的位置（px）。3D 每幀更新同一個物件 */
export interface Anchor {
  kind: ResidentKind
  sx: number
  sy: number
  /** 螢幕上的半徑（px） */
  sr: number
  /** 可見度 0…1（禁區、曲速、淡入淡出都算進去了） */
  vis: number
  onScreen: boolean
}

export interface Bubble {
  id: number
  kind: ResidentKind
  line: Localized
  anchor: Anchor
}

/** 焦點預算（LIFE.md §2.5） */
export const SPEECH = {
  /** 一句顯示多久（ms） */
  show: 2400,
  /** 兩句之間至少隔多久 */
  gap: 6000,
  /** IRIS 在講話時排隊，等超過這麼久就丟掉 */
  queue: 2000,
} as const

export interface SpeechInput {
  now: number
  /** 上一句開始的時間（沒講過是 −Infinity） */
  lastAt: number
  muted: boolean
  irisSpeaking: boolean
}

/** 現在可不可以講：'say' 講、'wait' IRIS 在講先排隊、'drop' 不講 */
export function speechVerdict(i: SpeechInput): 'say' | 'wait' | 'drop' {
  if (i.muted) return 'drop'
  if (i.now - i.lastAt < SPEECH.gap) return 'drop'
  return i.irisSpeaking ? 'wait' : 'say'
}

type Listener = () => void

const state = {
  hover: null as Anchor | null,
  /** 離畫面中心最近的可點居民（打招呼鈕、G 鍵） */
  nearest: null as Anchor | null,
  bubble: null as Bubble | null,
  /** 直式：DOM 量到的面板上緣（由上往下的比例，0…1）；沒有面板是 1。Dom.tsx 定時量 */
  panelTop: 1,
  /** 小行星帶被選中的那顆石頭（px；r＝半徑，0＝沒有）：中景／近景的居民在它周圍淡出（MW-24）。Dom.tsx 定時量 */
  avoid: { x: 0, y: 0, r: 0 },
}

const listeners = new Set<Listener>()
const frameListeners = new Set<Listener>()
const sparkListeners = new Set<(x: number, y: number) => void>()
const emit = () => listeners.forEach((l) => l())
const sub =
  <T>(set: Set<T>) =>
  (cb: T) => {
    set.add(cb)
    return () => {
      set.delete(cb)
    }
  }

let bubbleId = 0
let lastAt = -Infinity
let timer = 0
let pending: { kind: ResidentKind; line: Localized; anchor: Anchor; at: number } | null = null

function show(kind: ResidentKind, line: Localized, anchor: Anchor, now: number) {
  lastAt = now
  state.bubble = { id: ++bubbleId, kind, line, anchor }
  emit()
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    state.bubble = null
    emit()
  }, SPEECH.show)
}

export const bridge = {
  state,
  /** 低頻：hover／nearest／bubble 換了 */
  subscribe: sub(listeners),
  /** 每幀（3D 更新完螢幕座標之後） */
  onFrame: sub(frameListeners),
  onSpark: sub(sparkListeners),

  /** DOM → 3D：對離畫面中心最近的可點居民打招呼。3D 掛上時填進來；回傳有沒有對象 */
  greet: null as null | (() => boolean),

  setHover(anchor: Anchor | null) {
    if (state.hover === anchor) return
    state.hover = anchor
    document.documentElement.toggleAttribute('data-life-hover', !!anchor)
    emit()
  },
  setNearest(anchor: Anchor | null) {
    if (state.nearest === anchor) return
    state.nearest = anchor
    emit()
  },
  /** 居民說一句。muted／irisSpeaking 由呼叫的人從 guide.state 讀 */
  say(kind: ResidentKind, line: Localized, anchor: Anchor, muted: boolean, irisSpeaking: boolean) {
    const now = performance.now()
    const verdict = speechVerdict({ now, lastAt, muted, irisSpeaking })
    if (verdict === 'say') show(kind, line, anchor, now)
    else if (verdict === 'wait') pending = { kind, line, anchor, at: now }
  },
  spark(x: number, y: number) {
    sparkListeners.forEach((l) => l(x, y))
  },
  /** 3D 每幀呼叫一次 */
  tick(irisSpeaking: boolean) {
    if (pending) {
      const now = performance.now()
      if (now - pending.at > SPEECH.queue) pending = null
      else if (!irisSpeaking) {
        show(pending.kind, pending.line, pending.anchor, now)
        pending = null
      }
    }
    // 講到一半居民進了禁區／離開畫面：收掉
    const b = state.bubble
    if (b && (b.anchor.vis < 0.4 || !b.anchor.onScreen)) {
      state.bubble = null
      window.clearTimeout(timer)
      emit()
    }
    frameListeners.forEach((l) => l())
  },
  /** 3D 卸載（降到 static）時清乾淨 */
  reset() {
    pending = null
    window.clearTimeout(timer)
    state.hover = null
    state.nearest = null
    state.bubble = null
    bridge.greet = null
    document.documentElement.removeAttribute('data-life-hover')
    emit()
  },
}
