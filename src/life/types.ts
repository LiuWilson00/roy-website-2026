/**
 * 宇宙生態與彩蛋（MW-19 … MW-24）的共用型別。設計：docs/redesign/LIFE.md。
 *
 * 擁有者：MW-19（做完即凍結）。MW-20～23 只 import，不各自再定義；要加欄位先在鏈訊息板問（MW-24 代管）。
 * 這個資料夾的 types／catalog／bus／store 不可以 import three，也不可以被入口 chunk 靜態 import
 * （入口只有 LifeRoot.tsx 這個縫）。
 */
import type { BodyId, Localized, SectorId } from '../content/schema'
import type { Tier } from '../content/voyage'

export type { BodyId, Localized, SectorId, Tier }

/* ───────────────────────── 居民 ───────────────────────── */

/** 背景交通：其他太空船 */
export type ShipKind = 'hauler' | 'scout' | 'tender' | 'ark'
/** 外星生物 */
export type CreatureKind = 'whale' | 'jelly' | 'plankton' | 'pip'
/** 在地居民：九顆作品星球各一種＋三個區域各一種 */
export type LocalKind =
  | 'survey-drone' // planet-cadasu-pro
  | 'sync-shuttle' // planet-cadasu-saas
  | 'wisp' // planet-ghost
  | 'lantern-ferry' // planet-ceg-community
  | 'ring-butler' // planet-shangliu
  | 'ledger-freighter' // planet-laushu
  | 'exhibit-buoy' // planet-virsody
  | 'link-courier' // planet-hypelink
  | 'seat-lantern' // planet-window-seat（MW-30）
  | 'pad-tug' // launch
  | 'rock-miner' // belt
  | 'dock-hand' // signal

export type ResidentKind = ShipKind | CreatureKind | LocalKind
export type ResidentGroup = 'ship' | 'creature' | 'local'

/**
 * 景深層（LIFE.md §2.1）：
 * - far：離航線 40–90 單位，剪影／billboard，只當背景，不可點
 * - mid：離航線 10–25 單位，低面數 glb（instancing），可 hover／點
 * - near：跟 IRIS 同一個相機 local 空間的「事件」（打招呼、超車、編隊、跟飛），一次最多一個
 */
export type ResidentLayer = 'far' | 'mid' | 'near'

/** 行為（MW-21 各寫一個純函式：(t, seed, ctx) → 位置／朝向／clip） */
export type BehaviorId =
  | 'lane' // 沿航道等速往來
  | 'patrol' // 在一個點附近繞 8 字
  | 'orbit' // 繞一顆天體
  | 'drift' // 慢速漂游＋上下起伏
  | 'swarm' // 群聚（GPU points），被游標吸引
  | 'tag-along' // 跟在 IRIS 後面，被點到就逃
  | 'shuttle' // 在兩個點之間來回
  | 'hop' // 在幾個節點之間跳
  | 'flicker' // 忽明忽暗，游標靠近就淡出、離開再回來
  | 'moor' // 停泊不動，只有燈在閃

/** 對游標的反應 */
export type CursorReaction = 'none' | 'attract' | 'flee' | 'curious'

/** 每個 tier 同時存在的數量上限。static 一律 0（不載 three） */
export type TierCount = Readonly<Record<Exclude<Tier, 'static'>, number>>

/** glb 裡對應的東西（MW-20 產；清單在 src/assets3d/life/index.ts） */
export interface ResidentModel {
  /** public/models/life/<pack>.glb */
  pack: 'ships' | 'creatures' | 'locals'
  /** pack 裡的根節點名稱（PascalCase） */
  node: string
  /** 動畫 clip 名稱＝`<node>.<clip>`，例 `Whale.swim`。沒有 clip 的寫 [] */
  clips: readonly string[]
  /** 三角面上限（mid 層；far 層用 `<node>_LOD1`，≤ 這個數的 1/5） */
  maxTris: number
}

export interface ResidentDef {
  kind: ResidentKind
  group: ResidentGroup
  name: Localized
  /** 收集冊裡的一句介紹（≤ 30 字） */
  blurb: Localized
  /** 出現在哪些區域 */
  sectors: readonly SectorId[]
  /** 在地居民住在哪顆天體旁邊 */
  body?: BodyId
  /** 可以出現在哪些層；第一個是主要的 */
  layers: readonly ResidentLayer[]
  behavior: BehaviorId
  cursor: CursorReaction
  /** 可不可以點（hover 有鎖定框、點了有反應、算進收集冊） */
  pokeable: boolean
  count: TierCount
  /** 被點到時說的台詞（≤ 20 字，隨機一句）；沒有就只做動作 */
  lines?: readonly Localized[]
  /** null＝純程式畫（GPU points／sprite），沒有 glb */
  model: ResidentModel | null
  /** 255×255 的收集冊圖：/models/life/cards/<kind>.webp（low tier 的 billboard 也用它） */
  card: string
}

/** 近景事件：其他太空船跟 IRIS 的互動（一次一個，只在換場或站上閒置 ≥ 6 秒時發生） */
export type EncounterKind = 'flash' | 'overtake' | 'formation'

/* ───────────────────────── IRIS 外觀 ───────────────────────── */

export type PartSlot = 'thruster' | 'antenna' | 'wing' | 'charm'

export type ThrusterId = 'std' | 'ion-twin' | 'ramjet' | 'warp-coil'
export type AntennaId = 'std' | 'dish' | 'twin-whip' | 'halo'
export type WingId = 'std' | 'delta' | 'solar' | 'fin'
export type CharmId = 'none' | 'flag' | 'pip' | 'crown'
export type PartId = ThrusterId | AntennaId | WingId | CharmId

export type PaintId = 'factory' | 'midnight' | 'sunrise' | 'orchid' | 'blueprint' | 'aurora' | 'terminal' | 'gold'
export type GlowId = 'cyan' | 'magenta' | 'amber' | 'signal' | 'violet' | 'ice'
export type TrailId = GlowId | 'rainbow'

/** 可以被鎖住的東西的 id：`<類別>:<id>` */
export type UnlockId = `paint:${PaintId}` | `trail:${TrailId}` | `${PartSlot}:${PartId}`

export interface PartDef {
  slot: PartSlot
  id: PartId
  name: Localized
  /** iris-parts.glb 裡的節點名稱；null＝IRIS 本體原有的（或這個槽沒裝東西） */
  node: string | null
  /** 左右成對的槽（thruster、wing）：節點是 `<node>_L`／`<node>_R` */
  paired: boolean
  /** 預設就有的寫 null；鎖住的寫解鎖它的彩蛋；'all-eggs'＝全部彩蛋找齊 */
  unlockedBy: EggId | 'all-eggs' | null
}

export interface PaintDef {
  id: PaintId
  name: Localized
  /** 對應 iris.glb 的材質：Hull（機身）、Nacelle（次色）、Wing（翼板）、Gunmetal（深色件） */
  hull: string
  nacelle: string
  wing: string
  dark: string
  /** 特殊表面：blueprint＝線框疊加、ghost＝半透明、metal＝金屬度拉高 */
  finish: 'solid' | 'blueprint' | 'ghost' | 'metal'
  unlockedBy: EggId | null
}

export interface GlowDef {
  id: TrailId
  name: Localized
  /** #RRGGBB；rainbow 是隨時間轉色相，這裡放起始色 */
  color: string
  unlockedBy: EggId | null
}

/** IRIS 的外觀狀態（存 localStorage）。所有欄位都要能從壞資料回到預設值（store.sanitize） */
export interface IrisAppearance {
  /** 1–12 個字；HUD 的對話泡泡與機庫標題用 */
  name: string
  paint: PaintId
  /** 發光件（LensRing、Lens、Stripe、Thruster*、Antenna）的顏色 */
  glow: GlowId
  /** 尾跡（MW-14 的 GuideFx）的顏色 */
  trail: TrailId
  parts: { thruster: ThrusterId; antenna: AntennaId; wing: WingId; charm: CharmId }
}

/* ───────────────────────── 彩蛋與成就 ───────────────────────── */

export type EggId =
  | 'konami'
  | 'dizzy'
  | 'planet-knock'
  | 'whale-song'
  | 'all-creatures'
  | 'all-locals'
  | 'wave-back'
  | 'pip-friend'
  | 'night-sky'
  | 'console'
  | 'hidden-lane'
  | 'full-voyage'
  | 'captain-name'
  | 'lullaby'

export interface EggDef {
  id: EggId
  /** 找到之後顯示的名字 */
  name: Localized
  /** 還沒找到時收集冊給的模糊提示（不直接講答案） */
  hint: Localized
  /** 找到之後顯示的說明（講白怎麼觸發的） */
  found: Localized
  /** 找到時 IRIS 說的話（≤ 24 字） */
  line: Localized
  unlocks: readonly UnlockId[]
  /** static tier（沒有 3D）也觸發得到嗎；false 的在收集冊標「需要開啟動態」 */
  worksInStatic: boolean
  /** 觸控裝置的觸發方式跟桌機不同時寫在這裡（給收集冊與驗收腳本） */
  touch?: Localized
}

/** 進度（存 localStorage） */
export interface LifeProgress {
  /** 找到的彩蛋 → 找到的時間（ms） */
  eggs: Partial<Record<EggId, number>>
  /** 遇過（點過）的居民 → 第一次的時間 */
  met: Partial<Record<ResidentKind, number>>
  /** 已解鎖的零件／塗裝／尾跡 */
  unlocked: UnlockId[]
}

export interface LifeState {
  /** 存檔格式版本；不合就整份丟掉用預設 */
  v: 1
  appearance: IrisAppearance
  progress: LifeProgress
}

/* ───────────────────────── 事件 bus ───────────────────────── */

/**
 * 互動事件。居民（MW-21）與機庫（MW-22）只管「發」，彩蛋（MW-23）只管「聽」——兩邊不互相 import。
 * 新增事件：在這裡加一個成員（先在板上問）。
 */
export type LifeEvent =
  /** 居民第一次進到看得清楚的距離（每種每個 session 發一次） */
  | { type: 'resident:seen'; kind: ResidentKind }
  /** 點／輕觸／鍵盤 G 招呼到一個居民。count＝這個 session 對同一種連續點了幾次 */
  | { type: 'resident:poke'; kind: ResidentKind; count: number }
  /** 游標（或長按）停在居民身上滿 ms 毫秒 */
  | { type: 'resident:hold'; kind: ResidentKind; ms: number }
  /** 近景事件開始／結束；answered＝訪客在時限內回應了（點那艘船或按 G） */
  | { type: 'encounter:start'; encounter: EncounterKind; kind: ShipKind }
  | { type: 'encounter:end'; encounter: EncounterKind; kind: ShipKind; answered: boolean }
  /** pip 跟著 IRIS 過了一站（stations＝連續幾站沒被嚇跑） */
  | { type: 'pip:follow'; stations: number }
  /** 連點同一顆天體（1.5 秒內的連擊數） */
  | { type: 'body:knock'; body: BodyId; count: number }
  | { type: 'hangar:open' }
  | { type: 'hangar:close' }
  /** 機庫裡轉 IRIS：turns＝這次拖曳累積轉了幾圈（絕對值） */
  | { type: 'hangar:spin'; turns: number }
  | { type: 'iris:change'; appearance: IrisAppearance }
  /** IRIS 睡著／醒來（sleptMs＝睡了多久） */
  | { type: 'iris:sleep' }
  | { type: 'iris:wake'; sleptMs: number }
  /** 彩蛋被找到（store.findEgg 第一次成功時發） */
  | { type: 'egg:found'; egg: EggId; unlocks: readonly UnlockId[] }
  | { type: 'logbook:open' }

export type LifeEventType = LifeEvent['type']
export type LifeEventOf<T extends LifeEventType> = Extract<LifeEvent, { type: T }>

/* ───────────────────────── DOM 縫 ───────────────────────── */

/** `src/life/{residents,hangar,eggs}/Dom.tsx` 預設匯出的元件（LifeRoot 會找到就掛） */
export interface LifeDomProps {
  tier: Tier
}
