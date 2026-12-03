/**
 * 星系地圖：區域順序、捲動長度、強調色、每區的天體。
 *
 * 擁有者：MW-1（凍結）。引擎（MW-3）、資產（MW-4）、區域（MW-6／MW-7）都 import 這份，不各自再定義。
 * 要調數值（scrollVh、顏色）先在鏈訊息板說一聲，由 MW-3 改（MW-3 是這個檔在 MW-1 之後的代管者）。
 * 說明：docs/redesign/DESIGN.md §4。
 */

import type { BodyId, Localized, SectorId } from './schema'

export interface SectorDef {
  id: SectorId
  /** HUD 顯示的航段編號 */
  code: string
  /** 導覽與 HUD 用的短名 */
  name: Localized
  /** 這一區佔多少捲動長度（vh）。相機在這段距離內從上一站飛到這一站並停留 */
  scrollVh: number
  /** 這一區的光色（#RRGGBB）：只用在 3D 打光／星雲與一個 UI 重點，其餘 UI 用全站 token */
  accent: string
  /** 進入這一區的轉場（DESIGN.md §4.3） */
  transitionIn: 'boot' | 'ascent' | 'slingshot' | 'nebula' | 'warp' | 'drift' | 'beam'
  /** 這一區出現的天體 */
  bodies: BodyId[]
  /** 實作這一區的票 */
  owner: 'MW-6' | 'MW-7'
}

export const SECTORS: readonly SectorDef[] = [
  {
    id: 'launch',
    code: '00',
    name: { zh: '啟航', en: 'Launch' },
    scrollVh: 100,
    accent: '#3DE8FF',
    transitionIn: 'boot',
    bodies: ['launchpad'],
    owner: 'MW-7',
  },
  {
    id: 'origin',
    code: '01',
    name: { zh: '母星', en: 'Origin' },
    scrollVh: 200,
    accent: '#FFC978',
    transitionIn: 'ascent',
    bodies: ['homeworld'],
    owner: 'MW-7',
  },
  {
    id: 'trail',
    code: '02',
    name: { zh: '航跡', en: 'Trail' },
    scrollVh: 240,
    accent: '#7AA8FF',
    transitionIn: 'slingshot',
    bodies: ['beacon'],
    owner: 'MW-7',
  },
  {
    id: 'constellation',
    code: '03',
    name: { zh: '星座', en: 'Constellation' },
    scrollVh: 160,
    accent: '#9B7BFF',
    transitionIn: 'nebula',
    bodies: ['nebula'],
    owner: 'MW-7',
  },
  {
    id: 'works',
    code: '04',
    name: { zh: '作品星系', en: 'Works' },
    // 80vh 曲速＋每顆 featured 星球 WORKS_PLANET_VH（5 顆時 = 580）。星球數變了由引擎用 worksScrollVh() 算
    scrollVh: 580,
    accent: '#3DE8FF',
    transitionIn: 'warp',
    // 暫時隱藏（2026-12-03）：'planet-cadasu-pro'、'planet-cadasu-saas'、'planet-ghost' 跟著作品一起拿掉
    // （見 src/content/projects/index.ts 的 HIDDEN_PROJECT_SLUGS）。還原時照原順序加回最前面、scrollVh 改回 880。
    bodies: [
      'planet-ceg-community',
      'planet-shangliu',
      'planet-laushu',
      'planet-virsody',
      'planet-hypelink',
    ],
    owner: 'MW-6',
  },
  {
    id: 'belt',
    code: '05',
    name: { zh: '小行星帶', en: 'Archive Belt' },
    scrollVh: 180,
    accent: '#B8A78A',
    transitionIn: 'drift',
    bodies: ['asteroid-belt'],
    owner: 'MW-6',
  },
  {
    id: 'signal',
    code: '06',
    name: { zh: '訊號站', en: 'Signal' },
    scrollVh: 120,
    accent: '#5CFFB0',
    transitionIn: 'beam',
    bodies: ['signal-station'],
    owner: 'MW-7',
  },
] as const

/** 作品區：曲速進場佔的捲動長度 */
export const WORKS_WARP_VH = 80
/** 作品區：每顆 featured 星球佔的捲動長度（前 40% 飛近、後 60% 停留看 HUD） */
export const WORKS_PLANET_VH = 100

export const worksScrollVh = (featuredCount: number): number =>
  WORKS_WARP_VH + featuredCount * WORKS_PLANET_VH

/** 這顆天體目前有沒有排在某一區（沒排上的不畫、沒有站；它的在地居民與互動也一起關掉） */
export const isOnStage = (bodyId: BodyId): boolean => SECTORS.some((s) => s.bodies.includes(bodyId))

export const SECTOR_IDS: readonly SectorId[] = SECTORS.map((s) => s.id)

export const getSector = (id: SectorId): SectorDef => {
  const s = SECTORS.find((x) => x.id === id)
  if (!s) throw new Error(`unknown sector: ${id}`)
  return s
}

/** 導引探測器 */
export const GUIDE = {
  name: 'IRIS',
  /** glb 路徑（MW-4 產）。MW-3 在檔案還沒有時用 placeholder */
  model: '/models/guide/iris.glb',
  /** glb 內的動畫 clip 名稱（MW-4 照這組命名，MW-3 照這組播放） */
  clips: ['idle', 'cruise', 'boost', 'scan', 'dock'] as const,
  /** glb 內必須存在的節點名稱（程式會直接操作：鏡頭環轉速、噴口亮度、鏡頭朝向） */
  nodes: ['Body', 'LensRing', 'Lens', 'ThrusterL', 'ThrusterR', 'Antenna'] as const,
} as const

export type GuideClip = (typeof GUIDE.clips)[number]

// ───────────────────────── 引擎 ↔ 3D 資產的介面型別 ─────────────────────────

/**
 * 效能分級（DESIGN.md §9.1）。static＝沒有 WebGL（reduced-motion、不支援、省流量），畫面用海報圖與 CSS。
 */
export type Tier = 'high' | 'mid' | 'low' | 'static'

/**
 * 每個天體元件（src/assets3d/bodies/<BodyId>.tsx，MW-4）收到的 props。
 * 元件以原點為中心、半徑約 1 單位繪製；位置、縮放、出現時機由引擎（MW-3）包在外層控制。
 */
export interface BodyProps {
  tier: Exclude<Tier, 'static'>
  /** 這顆天體的強調色（#RRGGBB） */
  accent: string
  /** 相機離這顆天體多近：0＝還很遠、1＝停在它面前。每幀更新，用 ref 讀，不要放進 React state */
  proximity: { current: number }
  /** 這顆是不是目前的焦點（HUD 開著） */
  focused: boolean
}

/** static／low 分級與 OG 圖用的天體海報圖（MW-4 產，1024×1024 透明底 webp） */
export const bodyPoster = (id: BodyId): string => `/models/posters/${id}.webp`
