/**
 * 航程控制器：捲動（Lenis）→ 航程位置 s → 目前的區域／站／曲速強度，以及跳站、軟吸附、鎖捲動。
 *
 * 每幀更新的值放在 `voyage.state`（可變物件），用訂閱或在自己的 ticker／useFrame 裡讀；
 * 不進 React state。會觸發 re-render 的只有「換區」「換站」這種低頻事件（見 hooks.ts）。
 */
import Lenis from 'lenis'
import type { BodyId, SectorId } from '../content/schema'
import { SECTORS, PLANETS } from '../content'
import { bodyAccent } from './galaxy'
import { gsap } from './gsap'
import {
  bodySlug,
  buildLayout,
  nearestStation,
  sectorIndexAt,
  sectorProgressAt,
  stationAt,
  warpAt,
  type Layout,
  type Station,
} from './layout'
import { clamp, damp, lerp } from './math'
import { motion } from './motion'
import { isTouch, tierStore } from './tier'

export interface VoyageState {
  layout: Layout
  /** 平滑過的航程位置（vh）。相機、HUD 都用這個 */
  s: number
  /** 沒平滑的（＝捲動位置） */
  raw: number
  /** 0–1 */
  progress: number
  /** vh／秒，帶正負 */
  velocity: number
  sectorIndex: number
  sectorId: SectorId
  /** 每一區的進度 0–1，順序＝SECTORS */
  sectorProgress: number[]
  /** 目前在場的站；null＝正在換場 */
  station: Station | null
  /** 曲速強度 0–1 */
  warp: number
  /** 捲動被鎖住（case study 開著） */
  locked: boolean
  /** 正在程式跳站 */
  jumping: boolean
  /** 跳站的目的地（跟 Station.key 同一套；不是站就 null） */
  jumpTo: string | null
  /** 1vh 等於幾 px */
  vhPx: number
  /** static tier：原生捲動、區域高度由內容決定 */
  flat: boolean
}

type FrameListener = (state: VoyageState) => void

const state: VoyageState = {
  layout: buildLayout(),
  s: 0,
  raw: 0,
  progress: 0,
  velocity: 0,
  sectorIndex: 0,
  sectorId: SECTORS[0].id,
  sectorProgress: SECTORS.map(() => 0),
  station: null,
  warp: 0,
  locked: false,
  jumping: false,
  jumpTo: null,
  vhPx: 8,
  flat: true,
}

const frameListeners = new Set<FrameListener>()
const sectorListeners = new Set<FrameListener>()
const stationListeners = new Set<FrameListener>()
const layoutListeners = new Set<FrameListener>()
const lockListeners = new Set<FrameListener>()

let lenis: Lenis | null = null
let root: HTMLElement | null = null
let lastTime = 0
let lastRaw = -1
let idleSince = 0
let snapped = true
let lockCount = 0
let hashReady = false
let jumpTimer = 0

const emit = (set: Set<FrameListener>) => set.forEach((l) => l(state))
const sub = (set: Set<FrameListener>) => (cb: FrameListener) => {
  set.add(cb)
  return () => {
    set.delete(cb)
  }
}

const power3InOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function measure() {
  if (!root) return
  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-sector]'))
  if (sections.length !== SECTORS.length) return
  const stage = root.querySelector<HTMLElement>('.sector-stage')
  state.vhPx = (state.flat || !stage ? window.innerHeight : stage.offsetHeight) / 100 || 8
  state.layout = buildLayout(sections.map((el) => el.offsetHeight / state.vhPx))
  lastRaw = -1
  emit(layoutListeners)
}

function applyAccent() {
  const sector = state.layout.sectors[state.sectorIndex]
  const st = state.station
  const accent = st?.bodyId && st.sectorId === 'works' ? bodyAccent(st.bodyId, sector.def.accent) : sector.def.accent
  document.documentElement.style.setProperty('--c-accent', accent)
}

function syncHash() {
  if (!hashReady || state.locked || state.jumping) return
  const { pathname, search, hash } = window.location
  if (hash.startsWith('#works/')) return // case study 的網址不要蓋掉
  const next = state.sectorId === SECTORS[0].id ? '' : `#${state.sectorId}`
  if (hash !== next) history.replaceState(history.state, '', pathname + search + next)
}

function update(time: number) {
  const dt = Math.min(0.1, Math.max(0.001, time - lastTime))
  lastTime = time
  const { layout } = state
  const raw = clamp(window.scrollY / state.vhPx, 0, layout.maxVh)
  const tau = state.flat ? 0 : motion.scrub[tierStore.get()] * 0.5
  const prev = state.s
  let s = damp(prev, raw, tau, dt)
  if (Math.abs(raw - s) < 0.01) s = raw
  const moved = s !== prev || raw !== lastRaw

  if (raw !== lastRaw) {
    lastRaw = raw
    idleSince = time
    snapped = false
  } else if (!snapped && (time - idleSince) * 1000 >= motion.snap.idleMs) {
    snapped = true
    softSnap(raw)
  }
  if (!moved) {
    state.velocity = 0
    return
  }

  state.raw = raw
  state.s = s
  state.velocity = (s - prev) / dt
  state.progress = layout.maxVh > 0 ? s / layout.maxVh : 0
  state.warp = state.flat ? 0 : warpAt(layout, s)
  for (let i = 0; i < layout.sectors.length; i++) state.sectorProgress[i] = sectorProgressAt(layout.sectors[i], s)

  const sectorIndex = sectorIndexAt(layout, s)
  const station = stationAt(layout, s)
  const sectorChanged = sectorIndex !== state.sectorIndex
  const stationChanged = station?.key !== state.station?.key
  state.sectorIndex = sectorIndex
  state.sectorId = layout.sectors[sectorIndex].id
  state.station = station
  if (sectorChanged || stationChanged) applyAccent()
  if (sectorChanged) {
    syncHash()
    emit(sectorListeners)
  }
  if (stationChanged) emit(stationListeners)
  emit(frameListeners)
}

/** 軟吸附（DESIGN.md §5.4）：停手後離站很近才吸過去。觸控、low／static、鎖住或跳站中不吸 */
function softSnap(raw: number) {
  const tier = tierStore.get()
  if (!lenis || state.flat || state.locked || state.jumping || isTouch()) return
  if (tier !== 'high' && tier !== 'mid') return
  const st = nearestStation(state.layout, raw)
  const dist = Math.abs(st.atVh - raw)
  if (dist < 0.3 || dist > motion.snap.rangeVh) return
  lenis.scrollTo(st.atVh * state.vhPx, {
    duration: lerp(motion.snap.durMin, motion.snap.durMax, dist / motion.snap.rangeVh),
    easing: power3InOut,
  })
}

/** 把區域 id／BodyId／專案 slug 換成站 */
function resolveStation(target: string): Station | null {
  const { layout } = state
  const sector = layout.sectors.find((x) => x.id === target)
  if (sector) return sector.stations[0] ?? null
  const bodyId = PLANETS.find((p) => p.slug === target)?.body ?? target
  return (
    layout.stations.find((st) => st.key === bodyId) ??
    layout.stations.find((st) => bodySlug(st.key) === target) ??
    null
  )
}

function scrollToVh(vh: number, immediate: boolean) {
  const px = Math.round(vh * state.vhPx)
  const dist = Math.abs(vh - state.raw)
  if (immediate || !lenis || dist < 0.5) {
    if (lenis) lenis.scrollTo(px, { immediate: true, force: true })
    else window.scrollTo({ top: px, behavior: 'instant' as ScrollBehavior })
    return
  }
  const duration = lerp(motion.jump.durMin, motion.jump.durMax, clamp(dist / 600))
  state.jumping = true
  state.jumpTo = nearestStation(state.layout, px / state.vhPx).key
  window.clearTimeout(jumpTimer)
  const done = () => {
    state.jumping = false
    state.jumpTo = null
    syncHash()
  }
  jumpTimer = window.setTimeout(done, duration * 1000 + 200)
  lenis.scrollTo(px, { duration, easing: power3InOut, force: true, onComplete: done })
}

export interface GoToOptions {
  /** 不播飛行，直接到 */
  immediate?: boolean
}

export const voyage = {
  state,
  onFrame: sub(frameListeners),
  onSector: sub(sectorListeners),
  onStation: sub(stationListeners),
  onLayout: sub(layoutListeners),
  onLock: sub(lockListeners),

  /**
   * 跳站。target：區域 id（'origin'）、作品星球的 BodyId（'planet-ghost'）或專案 slug（'ghost'）。
   * 回傳找不找得到。
   */
  goTo(target: string, opts: GoToOptions = {}): boolean {
    const st = resolveStation(target)
    if (!st) return false
    if (state.flat) {
      // static tier：區域高度由內容決定，直接捲到元素
      const el =
        document.querySelector<HTMLElement>(`[data-station="${st.key}"]`) ?? document.getElementById(st.sectorId)
      el?.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' })
      return true
    }
    scrollToVh(st.atVh, opts.immediate === true)
    return true
  },
  next(): void {
    const { layout, raw } = state
    const st = layout.stations.find((x) => x.atVh > raw + 1)
    if (st) voyage.goTo(st.key)
  },
  prev(): void {
    const { layout, raw } = state
    const before = layout.stations.filter((x) => x.atVh < raw - 1)
    const st = before[before.length - 1]
    if (st) voyage.goTo(st.key)
  },
  /** 站對應的專案 slug（作品星球才有） */
  stationSlug(st: Station | null = state.station): string | null {
    if (!st?.bodyId || st.sectorId !== 'works') return null
    return PLANETS.find((p) => p.body === st.bodyId)?.slug ?? bodySlug(st.bodyId)
  },
  bodyOfSlug(slug: string): BodyId | null {
    return (resolveStation(slug)?.bodyId as BodyId | undefined) ?? null
  },
  /** 開始把目前區域寫進網址 hash（讀完初始深連結之後才開） */
  enableHashSync() {
    hashReady = true
  },
  refresh: measure,
}

/** case study 之類的覆蓋層開啟時鎖住主捲動。可巢狀（計數） */
export function scrollLock(on: boolean): void {
  lockCount = Math.max(0, lockCount + (on ? 1 : -1))
  const locked = lockCount > 0
  if (locked === state.locked) return
  state.locked = locked
  if (locked) lenis?.stop()
  else lenis?.start()
  document.documentElement.classList.toggle('is-locked', locked)
  emit(lockListeners)
}

/**
 * 掛上捲動。flat＝static tier（不開 Lenis、不吸附）。回傳卸載函式。
 * 由 <Voyage> 呼叫，區域不用管。
 */
export function mountVoyage(el: HTMLElement, flat: boolean): () => void {
  root = el
  state.flat = flat
  document.documentElement.classList.toggle('is-flat', flat)
  if (!flat) {
    lenis = new Lenis({ autoRaf: false, lerp: 0.11, wheelMultiplier: 1, syncTouch: false })
    if (state.locked) lenis.stop()
  }
  measure()
  lastTime = gsap.ticker.time
  const tick = (time: number) => {
    lenis?.raf(time * 1000)
    update(time)
  }
  gsap.ticker.add(tick)
  const ro = new ResizeObserver(() => measure())
  ro.observe(el)
  window.addEventListener('resize', measure)
  applyAccent()
  return () => {
    gsap.ticker.remove(tick)
    ro.disconnect()
    window.removeEventListener('resize', measure)
    lenis?.destroy()
    lenis = null
    root = null
  }
}
