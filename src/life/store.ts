/**
 * IRIS 外觀＋彩蛋進度的 store（LIFE.md §6.3）。存 localStorage（key `life-v1`），壞資料一律清洗回預設。
 * 機庫（MW-22）寫外觀、彩蛋（MW-23）寫進度；3D 的 IRIS 與 HUD 用 `subscribe` 讀。
 * React 裡：`useSyncExternalStore(lifeStore.subscribe, lifeStore.get)`（`get()` 在沒變時回同一個物件）。
 */
import { life, type LifeBus } from './bus'
import {
  ALL_EGGS_REWARD,
  ALL_UNLOCK_IDS,
  DEFAULT_APPEARANCE,
  DEFAULT_UNLOCKED,
  EGGS,
  GLOWS,
  NAME_MAX,
  PAINTS,
  PARTS,
  PART_SLOTS,
  RESIDENTS,
  getEgg,
} from './catalog'
import type { EggId, IrisAppearance, LifeProgress, LifeState, PartSlot, ResidentKind, UnlockId } from './types'

export const LIFE_STORAGE_KEY = 'life-v1'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** 外觀的部分更新（parts 也可以只給一個槽） */
export type AppearancePatch = Partial<Omit<IrisAppearance, 'parts'>> & { parts?: Partial<IrisAppearance['parts']> }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** 名字：去掉控制字元與角括號、壓空白、最多 NAME_MAX 個字；空的回預設 */
export function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_APPEARANCE.name
  const clean = [...raw.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim()
  return clean || DEFAULT_APPEARANCE.name
}

function sanitizeUnlocked(raw: unknown): UnlockId[] {
  const set = new Set<UnlockId>(DEFAULT_UNLOCKED)
  if (Array.isArray(raw)) {
    for (const id of raw) if ((ALL_UNLOCK_IDS as readonly unknown[]).includes(id)) set.add(id as UnlockId)
  }
  // 照清單順序排，結果穩定
  return ALL_UNLOCK_IDS.filter((id) => set.has(id))
}

function sanitizeStamps<K extends string>(raw: unknown, keys: readonly K[]): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {}
  if (!isRecord(raw)) return out
  for (const key of keys) {
    const v = raw[key]
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) out[key] = v
  }
  return out
}

function sanitizeAppearance(raw: unknown, unlocked: readonly UnlockId[]): IrisAppearance {
  const src = isRecord(raw) ? raw : {}
  const parts = isRecord(src.parts) ? src.parts : {}
  const has = (id: UnlockId) => unlocked.includes(id)
  const pick = <T extends string>(value: unknown, prefix: string, valid: readonly T[], fallback: T): T =>
    typeof value === 'string' && (valid as readonly string[]).includes(value) && has(`${prefix}:${value}` as UnlockId)
      ? (value as T)
      : fallback
  const partIds = (slot: PartSlot) => PARTS.filter((p) => p.slot === slot).map((p) => p.id)
  const d = DEFAULT_APPEARANCE
  return {
    name: sanitizeName(src.name),
    paint: pick(src.paint, 'paint', PAINTS.map((p) => p.id), d.paint),
    // 發光色沒有鎖：只要是 rainbow 以外的合法色
    glow:
      typeof src.glow === 'string' && GLOWS.some((g) => g.id === src.glow && g.id !== 'rainbow')
        ? (src.glow as IrisAppearance['glow'])
        : d.glow,
    trail: pick(src.trail, 'trail', GLOWS.map((g) => g.id), d.trail),
    parts: {
      thruster: pick(parts.thruster, 'thruster', partIds('thruster'), d.parts.thruster) as IrisAppearance['parts']['thruster'],
      antenna: pick(parts.antenna, 'antenna', partIds('antenna'), d.parts.antenna) as IrisAppearance['parts']['antenna'],
      wing: pick(parts.wing, 'wing', partIds('wing'), d.parts.wing) as IrisAppearance['parts']['wing'],
      charm: pick(parts.charm, 'charm', partIds('charm'), d.parts.charm) as IrisAppearance['parts']['charm'],
    },
  }
}

/** 把任何東西（舊版、被改壞的、null）變成合法的 LifeState。純函式 */
export function sanitize(raw: unknown): LifeState {
  const src = isRecord(raw) && raw.v === 1 ? raw : {}
  const progressSrc = isRecord(src.progress) ? src.progress : {}
  const progress: LifeProgress = {
    eggs: sanitizeStamps(progressSrc.eggs, EGGS.map((e) => e.id)),
    met: sanitizeStamps(progressSrc.met, RESIDENTS.map((r) => r.kind)),
    unlocked: sanitizeUnlocked(progressSrc.unlocked),
  }
  return { v: 1, appearance: sanitizeAppearance(src.appearance, progress.unlocked), progress }
}

export interface LifeStore {
  /** 目前的狀態（不可變；沒變時是同一個物件） */
  get(): LifeState
  subscribe(cb: () => void): () => void
  /** 改外觀。鎖住或不存在的選項會被忽略（那一欄維持原值）。回傳套用後的外觀，並發 `iris:change` */
  setAppearance(patch: AppearancePatch): IrisAppearance
  /** 還原預設外觀（進度不動） */
  resetAppearance(): IrisAppearance
  isUnlocked(id: UnlockId): boolean
  /** 記一次遇到居民；第一次回 true */
  meet(kind: ResidentKind): boolean
  /** 記一個彩蛋；第一次回 true，並解鎖它的獎勵、發 `egg:found`（全部找齊時一併解鎖 ALL_EGGS_REWARD） */
  findEgg(id: EggId): boolean
  hasEgg(id: EggId): boolean
  /** 清掉進度與解鎖（外觀裡用到被鎖回去的東西也會回預設）。收集冊的「重新開始」用 */
  resetProgress(): void
}

export function createLifeStore(storage: StorageLike | null, bus: LifeBus = life, now: () => number = Date.now): LifeStore {
  let state: LifeState = sanitize(null)
  try {
    const text = storage?.getItem(LIFE_STORAGE_KEY)
    if (text) state = sanitize(JSON.parse(text))
  } catch {
    /* 無痕模式或壞 JSON：用預設 */
  }
  const listeners = new Set<() => void>()

  const commit = (next: LifeState) => {
    state = next
    try {
      storage?.setItem(LIFE_STORAGE_KEY, JSON.stringify(next))
    } catch {
      /* 存不了就只留在記憶體 */
    }
    listeners.forEach((l) => l())
  }

  const withUnlocks = (unlocked: readonly UnlockId[], add: readonly UnlockId[]): UnlockId[] =>
    ALL_UNLOCK_IDS.filter((id) => unlocked.includes(id) || add.includes(id))

  return {
    get: () => state,
    subscribe(cb) {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
    setAppearance(patch) {
      const cur = state.appearance
      const merged = { ...cur, ...patch, parts: { ...cur.parts, ...patch.parts } }
      // 逐欄清洗：不合法或鎖住的欄位退回「目前的值」而不是預設值
      const clean = sanitizeAppearance(merged, state.progress.unlocked)
      const keep = <T,>(next: T, wanted: unknown, current: T): T => (next === wanted ? next : current)
      const appearance: IrisAppearance = {
        name: patch.name === undefined ? cur.name : clean.name,
        paint: keep(clean.paint, merged.paint, cur.paint),
        glow: keep(clean.glow, merged.glow, cur.glow),
        trail: keep(clean.trail, merged.trail, cur.trail),
        parts: {
          thruster: keep(clean.parts.thruster, merged.parts.thruster, cur.parts.thruster),
          antenna: keep(clean.parts.antenna, merged.parts.antenna, cur.parts.antenna),
          wing: keep(clean.parts.wing, merged.parts.wing, cur.parts.wing),
          charm: keep(clean.parts.charm, merged.parts.charm, cur.parts.charm),
        },
      }
      if (JSON.stringify(appearance) === JSON.stringify(cur)) return cur
      commit({ ...state, appearance })
      bus.emit({ type: 'iris:change', appearance })
      return appearance
    },
    resetAppearance() {
      const appearance: IrisAppearance = { ...DEFAULT_APPEARANCE, parts: { ...DEFAULT_APPEARANCE.parts } }
      if (JSON.stringify(appearance) === JSON.stringify(state.appearance)) return state.appearance
      commit({ ...state, appearance })
      bus.emit({ type: 'iris:change', appearance })
      return appearance
    },
    isUnlocked: (id) => state.progress.unlocked.includes(id),
    meet(kind) {
      if (state.progress.met[kind]) return false
      commit({ ...state, progress: { ...state.progress, met: { ...state.progress.met, [kind]: now() } } })
      return true
    },
    hasEgg: (id) => Boolean(state.progress.eggs[id]),
    findEgg(id) {
      if (state.progress.eggs[id]) return false
      const egg = getEgg(id)
      const eggs = { ...state.progress.eggs, [id]: now() }
      const complete = EGGS.every((e) => eggs[e.id])
      const unlocks = [...egg.unlocks, ...(complete ? ALL_EGGS_REWARD : [])]
      commit({ ...state, progress: { ...state.progress, eggs, unlocked: withUnlocks(state.progress.unlocked, unlocks) } })
      bus.emit({ type: 'egg:found', egg: id, unlocks })
      return true
    },
    resetProgress() {
      const progress: LifeProgress = { eggs: {}, met: {}, unlocked: [...DEFAULT_UNLOCKED] }
      const appearance = sanitizeAppearance(state.appearance, progress.unlocked)
      const changed = JSON.stringify(appearance) !== JSON.stringify(state.appearance)
      commit({ v: 1, appearance: changed ? appearance : state.appearance, progress })
      if (changed) bus.emit({ type: 'iris:change', appearance })
    },
  }
}

function browserStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** 全站唯一的 store */
export const lifeStore: LifeStore = createLifeStore(browserStorage())

/** 給 PART_SLOTS 迴圈用的小工具：某個槽目前裝的零件 */
export const partOf = (appearance: IrisAppearance, slot: PartSlot) => appearance.parts[slot]
export { PART_SLOTS }
