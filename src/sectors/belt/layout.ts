/**
 * 小行星帶的版面（純函式，有測試）：每個舊專案一顆石頭。
 * 位置用 slug 當種子（每次載入都一樣）；大小依年份（越新越大）；形狀是不規則多邊形。
 */
import type { Project, ProjectCategory } from '../../content/schema'

export type BeltFilter = 'all' | 'web' | 'product' | 'realtime'

const GROUPS: Record<Exclude<BeltFilter, 'all'>, ProjectCategory[]> = {
  web: ['web', 'campaign'],
  product: ['saas', 'platform', 'sdk', 'internal', 'desktop', 'ai', 'mobile'],
  realtime: ['igaming', 'game'],
}

export const BELT_FILTERS: BeltFilter[] = ['all', 'web', 'product', 'realtime']

export const matchesFilter = (p: Pick<Project, 'category'>, filter: BeltFilter): boolean =>
  filter === 'all' || GROUPS[filter].includes(p.category)

export const yearOf = (p: Pick<Project, 'period'>): number => Number(p.period.start.slice(0, 4))

/** 新的在前；同年照 order */
export const sortByRecency = <T extends Pick<Project, 'period' | 'order'>>(list: T[]): T[] =>
  [...list].sort((a, b) => (a.period.start < b.period.start ? 1 : a.period.start > b.period.start ? -1 : a.order - b.order))

export interface Rock {
  slug: string
  /** 中心位置，0–1（相對於石塊區的寬高） */
  x: number
  y: number
  /** 直徑（px） */
  size: number
  /** 多邊形頂點，viewBox 0 0 100 100 */
  points: string
  /** 坑洞 [x, y, 半徑]（讓石頭看起來是石頭） */
  craters: [number, number, number][]
  /** 0–1：越大越「近」（視差與漂移幅度） */
  depth: number
  /** 漂移動畫的延遲（秒，負值＝從中間開始） */
  delay: number
  dark: boolean
}

/** 字串 → 可重現的亂數產生器（mulberry32） */
export function seeded(key: string): () => number {
  let h = 1779033703 ^ key.length
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const MIN_SIZE = 46
const MAX_SIZE = 90

function rockShape(rand: () => number): { points: string; craters: [number, number, number][] } {
  const n = 11 + Math.floor(rand() * 4)
  const verts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.3
    const r = 34 + rand() * 14
    verts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r])
  }
  const f = (v: number) => v.toFixed(1)
  // 三個坑分在三個方向，大小遞減，不會疊在一起
  const turn = rand() * Math.PI * 2
  const craters = [8, 5.5, 3.5].map((r, i): [number, number, number] => {
    const a = turn + i * 2.1
    const d = 13 + rand() * 7
    return [Math.round(50 + Math.cos(a) * d), Math.round(50 + Math.sin(a) * d), r]
  })
  return {
    points: verts.map(([x, y]) => `${f(x)},${f(y)}`).join(' '),
    craters,
  }
}

/**
 * 把專案排成一條斜向的帶子：抖動過的格點（不會疊在一起），中間那排最密。
 * 傳進來的順序＝排的順序（建議先 sortByRecency，新的在左上）。
 */
export function beltLayout(projects: Pick<Project, 'slug' | 'period' | 'category'>[]): Rock[] {
  if (projects.length === 0) return []
  const years = projects.map(yearOf)
  const minY = Math.min(...years)
  const span = Math.max(1, Math.max(...years) - minY)
  const rows = projects.length > 14 ? 3 : projects.length > 6 ? 2 : 1
  const cols = Math.ceil(projects.length / rows)
  return projects.map((p, i) => {
    const rand = seeded(p.slug)
    const col = i % cols
    const row = Math.floor(i / cols)
    const cx = (col + 0.5 + (row % 2 ? 0.25 : -0.1)) / cols
    // 帶子從左上斜到右下
    const band = (row + 0.5) / rows
    const tilt = (cx - 0.5) * 0.22
    const x = Math.min(0.95, Math.max(0.05, cx + (rand() - 0.5) * (0.45 / cols)))
    const y = Math.min(0.92, Math.max(0.08, 0.14 + band * 0.72 + tilt + (rand() - 0.5) * (0.3 / rows)))
    const t = (yearOf(p) - minY) / span
    const shape = rockShape(rand)
    return {
      slug: p.slug,
      x,
      y,
      size: Math.round(MIN_SIZE + (MAX_SIZE - MIN_SIZE) * t),
      ...shape,
      depth: Math.round((0.3 + rand() * 0.7) * 100) / 100,
      delay: -Math.round(rand() * 80) / 10,
      dark: p.category === 'igaming',
    }
  })
}
