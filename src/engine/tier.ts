/**
 * 效能分級（DESIGN.md §9.1）：high／mid／low／static。
 * - 偵測一次，寫在 <html data-tier>；執行中只降不升（degrade）。
 * - `?tier=` 強制（鎖住，不自動降級）；頂列的「減少動態」存 localStorage，等同 static。
 */
import { useSyncExternalStore } from 'react'
import type { Tier } from '../content/voyage'

export type { Tier }

export interface TierEnv {
  /** ?tier= 的值 */
  forced?: string | null
  /** 使用者手動切的「減少動態」 */
  userReduced?: boolean
  reducedMotion?: boolean
  saveData?: boolean
  webgl2?: boolean
  touch?: boolean
  /** 視窗短邊（px） */
  minSide?: number
  deviceMemory?: number
  cores?: number
  /** WEBGL_debug_renderer_info 的 renderer 字串 */
  renderer?: string
}

const TIERS: readonly Tier[] = ['high', 'mid', 'low', 'static']
const isTier = (v: unknown): v is Tier => typeof v === 'string' && (TIERS as readonly string[]).includes(v)

const STRONG_GPU = /apple m\d|apple gpu|nvidia|geforce|rtx|gtx|radeon rx|radeon pro|arc\(tm\)|quadro/i
const WEAK_GPU = /swiftshader|llvmpipe|software|mali-4|mali-t|adreno \(tm\) [2-5]\d\d|powervr|intel.*hd graphics [2-5]\d{3}/i

/** 純函式，方便測。回傳 tier 與是不是被鎖住 */
export function decideTier(env: TierEnv): { tier: Tier; locked: boolean } {
  if (isTier(env.forced)) return { tier: env.forced, locked: true }
  if (env.userReduced || env.reducedMotion || env.saveData || env.webgl2 === false) {
    return { tier: 'static', locked: true }
  }
  const mem = env.deviceMemory ?? 8
  const cores = env.cores ?? 8
  const renderer = env.renderer ?? ''
  if (WEAK_GPU.test(renderer)) return { tier: 'low', locked: false }
  if (env.touch) {
    // 手機／平板：最高 mid
    if (mem <= 4 || cores <= 4) return { tier: 'low', locked: false }
    return { tier: 'mid', locked: false }
  }
  if (mem <= 4 || cores <= 4) return { tier: 'mid', locked: false }
  if (STRONG_GPU.test(renderer)) return { tier: 'high', locked: false }
  return { tier: 'mid', locked: false }
}

const REDUCE_KEY = 'reduce-motion'

function probeWebGL(): { ok: boolean; renderer: string } {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    if (!gl) return { ok: false, renderer: '' }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return { ok: true, renderer }
  } catch {
    return { ok: false, renderer: '' }
  }
}

export function readEnv(): TierEnv {
  if (typeof window === 'undefined') return { webgl2: false }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  const gl = probeWebGL()
  return {
    forced: new URLSearchParams(window.location.search).get('tier'),
    userReduced: readUserReduced(),
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: nav.connection?.saveData === true,
    webgl2: gl.ok,
    touch: window.matchMedia('(pointer: coarse)').matches || nav.maxTouchPoints > 0,
    minSide: Math.min(window.innerWidth, window.innerHeight),
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    renderer: gl.renderer,
  }
}

function readUserReduced(): boolean {
  try {
    return localStorage.getItem(REDUCE_KEY) === '1'
  } catch {
    return false
  }
}

// ───────────────────────── store ─────────────────────────

interface TierState {
  tier: Tier
  locked: boolean
  env: TierEnv
}

let state: TierState = { tier: 'static', locked: true, env: {} }
let ready = false
const listeners = new Set<() => void>()

function commit(next: TierState) {
  state = next
  if (typeof document !== 'undefined') document.documentElement.dataset.tier = next.tier
  listeners.forEach((l) => l())
}

function ensure() {
  if (ready || typeof window === 'undefined') return
  ready = true
  const env = readEnv()
  commit({ ...decideTier(env), env })
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
    const e = readEnv()
    commit({ ...decideTier(e), env: e })
  })
}

export const tierStore = {
  get(): Tier {
    ensure()
    return state.tier
  },
  get locked(): boolean {
    ensure()
    return state.locked
  },
  get env(): TierEnv {
    ensure()
    return state.env
  },
  subscribe(cb: () => void): () => void {
    ensure()
    listeners.add(cb)
    return () => listeners.delete(cb)
  },
  /** 執行中掉幀：降一級（最低到 low；被鎖住就不動）。回傳有沒有降 */
  degrade(): boolean {
    ensure()
    if (state.locked) return false
    const next: Tier | null = state.tier === 'high' ? 'mid' : state.tier === 'mid' ? 'low' : null
    if (!next) return false
    commit({ ...state, tier: next })
    return true
  },
  /** debug 面板用：直接指定並鎖住 */
  force(tier: Tier) {
    ensure()
    commit({ ...state, tier, locked: true })
  },
  /** 頂列的「減少動態」開關 */
  setUserReduced(on: boolean) {
    try {
      if (on) localStorage.setItem(REDUCE_KEY, '1')
      else localStorage.removeItem(REDUCE_KEY)
    } catch {
      /* 無痕模式 */
    }
    const env = readEnv()
    commit({ ...decideTier(env), env })
  },
  get userReduced(): boolean {
    return readUserReduced()
  },
}

/** 目前的 tier（變了會 re-render） */
export function useTier(): Tier {
  return useSyncExternalStore(tierStore.subscribe, tierStore.get, () => 'static' as Tier)
}

/** 小模組用：是不是該直接顯示最終狀態（static tier＝reduced-motion／無 WebGL／省流量） */
export function useReducedMotion(): boolean {
  return useTier() === 'static'
}

export const isReduced = (): boolean => tierStore.get() === 'static'

/** 觸控裝置：hover 類效果不啟用 */
export const isTouch = (): boolean =>
  typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0)
