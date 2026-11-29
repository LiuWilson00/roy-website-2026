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

/** 塗裝：iris.glb 四個具名材質的顏色＋表面（LIFE.md §4.3）。引擎不認得清單，機庫（src/life/hangar）解析好再給 */
export interface GuidePaint {
  hull: string
  nacelle: string
  wing: string
  dark: string
  finish: 'solid' | 'blueprint' | 'ghost' | 'metal'
}
/** 一個槽裝的零件：iris-parts.glb 的節點名稱；null＝原廠 */
export interface GuidePart {
  node: string
  paired: boolean
}
/** IRIS 的外觀（已解析成顏色與節點）。null 的欄位＝原廠／引擎原本的行為 */
export interface GuideLook {
  name: string
  /** 發光件顏色 #RRGGBB */
  glow: string
  /** 尾跡與推進器：#RRGGBB、'rainbow'，或 null＝跟著區域強調色（原本的行為） */
  trail: string | null
  paint: GuidePaint | null
  parts: { thruster: GuidePart | null; antenna: GuidePart | null; wing: GuidePart | null; charm: GuidePart | null }
}
export const DEFAULT_LOOK: GuideLook = {
  name: 'IRIS',
  glow: '#3de8ff',
  trail: null,
  paint: null,
  parts: { thruster: null, antenna: null, wing: null, charm: null },
}

/**
 * 機庫模式（LIFE.md §4.2）。open／mobile 走 setHangar（會通知）；其餘是每幀的值，DOM 直接寫、3D 直接讀，不通知。
 */
const hangar = {
  open: false,
  /** 預覽區的中心（NDC，−1…1）與 IRIS 佔螢幕高的比例 */
  cx: 0,
  cy: 0,
  size: 0.3,
  /** 訪客拖出來的 yaw（弧度）；沒在拖時 3D 端會慢慢拉回 rest */
  yaw: 0,
  rest: 0,
  dragging: false,
  /** 3D 端寫回：目前顯示的 yaw（給角度讀數） */
  shown: 0,
  /** 搖頭（選到鎖住的選項）／閃一下（換裝）的時間點（performance.now() 秒） */
  shakeAt: -10,
  pulseAt: -10,
  /** 立正（面向訪客、挺直 1.4 秒）／伸展（睡醒，1.2 秒）的時間點（MW-24 彩蛋回饋）；機庫沒開也有效 */
  saluteAt: -10,
  stretchAt: -10,
  /** 游標在 IRIS 按鈕上 */
  hover: false,
}

const state = {
  mode: 'idle' as GuideMode,
  /** IRIS 正在看的東西：天體 id 或世界座標；null＝看前進方向 */
  focus: null as GuideTarget,
  line: null as GuideLine | null,
  /** 台詞開關（存 localStorage） */
  muted: false,
  look: DEFAULT_LOOK as GuideLook,
  hangar,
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
  /** 換外觀（機庫呼叫；整個物件換掉，沒變就不要呼叫） */
  setLook(look: GuideLook) {
    state.look = look
    emit()
  },
  /** 開／關機庫姿勢，或改預覽區位置 */
  setHangar(patch: Partial<Pick<typeof hangar, 'open' | 'cx' | 'cy' | 'size'>>) {
    Object.assign(hangar, patch)
    if (patch.open) {
      hangar.yaw = 0
      hangar.rest = 0
      hangar.dragging = false
    }
    emit()
  },
  /** 引擎內部：狀態機算出的模式 */
  setMode(mode: GuideMode) {
    if (state.mode === mode) return
    state.mode = mode
    emit()
  },
}
