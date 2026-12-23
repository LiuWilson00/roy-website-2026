/**
 * MW-25 大型相遇的「舞台」：每個區域一場（星鯨從前方橫越、貨船船隊編隊經過、水母群包圍 IRIS…）。
 * 這裡只有時機與路徑的純函式＋一份共用狀態（不 import three）；誰來演在 ./residents/setpieces.ts 與 creatures.ts。
 *
 * 規則（LIFE.md §2.5 的焦點預算照舊）：
 * - 一次只有一場；近景事件（打招呼、超車、編隊）進行中不開始，反過來也一樣（stage.near／stage.piece 互相讓）。
 * - 每個區域每次造訪最多一場，同一區兩場之間至少隔 COOLDOWN 秒——一次航程不會一直重複。
 * - 到站後 ARRIVE_QUIET 秒內不開始（不搶面板進場）；曲速、跳站、case study／機庫開著不開始，進行中的直接收掉。
 * - 路徑都在天體那一側或畫面上緣；中景的照樣過 keepOut（不會壓到面板）。
 */
import type { SectorId } from '../types'
import { smooth, type Out3 } from './behaviors'

export type PieceId = SectorId

export const PIECES: Record<PieceId, { dur: number; pack: 'ships' | 'creatures'; title: string }> = {
  launch: { dur: 7, pack: 'ships', title: '偵察機三機編隊低空掠過發射平台' },
  origin: { dur: 22, pack: 'ships', title: '殖民船從母星邊緣升起' },
  trail: { dur: 16, pack: 'ships', title: '貨船船隊（五艘＋護航）從頭頂編隊超過' },
  constellation: { dur: 18, pack: 'creatures', title: '星鯨從畫面前方緩慢橫越' },
  works: { dur: 6, pack: 'ships', title: '偵察機五機 V 字編隊從星球之間穿過' },
  belt: { dur: 14, pack: 'creatures', title: '一小群水母從下方升起、飄過 IRIS 後面' },
  signal: { dur: 18, pack: 'ships', title: '進港的船隊排隊靠站' },
}

export const STAGE_RULES = {
  /** 進到一個區域後多久才開始（秒） */
  delay: 1.6,
  /** 到站後幾秒內不開始 */
  arriveQuiet: 3,
  /** 同一區兩場之間至少隔多久（秒） */
  cooldown: 120,
  /** 兩場（不同區）之間至少隔多久 */
  gap: 8,
} as const

export interface StageState {
  /** 正在演的那一場 */
  piece: PieceId | null
  /** 這一場開始的時間（居民的累積時間 ctx.t） */
  t0: number
  /** 近景事件進行中（near.ts 寫） */
  near: boolean
  /** 上一場結束的時間 */
  lastEnd: number
  /** 每一區上次演的時間 */
  played: Partial<Record<PieceId, number>>
  /** 驗收／debug：強制演這一場（window.__lifeSetpiece） */
  request: PieceId | null
  /** 目前這一場看得見幾隻（驗收用） */
  visible: number
}

export const stage: StageState = { piece: null, t0: 0, near: false, lastEnd: -1e6, played: {}, request: null, visible: 0 }

export interface StageInput {
  sectorId: SectorId
  /** 進這一區多久了 */
  sinceSector: number
  hasStation: boolean
  sinceArrive: number
  /** 曲速、跳站、覆蓋層開著 */
  blocked: boolean
  t: number
}

/** 現在可不可以開始這一區的大型相遇（純函式，有測試） */
export function canStartPiece(s: Pick<StageState, 'piece' | 'near' | 'lastEnd' | 'played'>, i: StageInput): boolean {
  if (i.blocked || s.piece || s.near) return false
  if (i.sinceSector < STAGE_RULES.delay) return false
  if (i.hasStation && i.sinceArrive < STAGE_RULES.arriveQuiet) return false
  if (i.t - s.lastEnd < STAGE_RULES.gap) return false
  const last = s.played[i.sectorId]
  return last == null || i.t - last >= STAGE_RULES.cooldown
}

/** 一場的淡入淡出（頭 1.2 秒淡入、最後 1.5 秒淡出） */
export const pieceFade = (e: number, dur: number): number => (e < 0 || e > dur ? 0 : Math.min(smooth(e / 1.2), smooth((dur - e) / 1.5)))

/* ───────────────────────── 導演：每幀呼叫一次（scene/index.tsx），決定現在演哪一場 ───────────────────────── */

const clock = { sector: null as SectorId | null, since: 0 }
/** 哪些 pack 的演員已經載好（setpieces／creatures 建立時登記） */
export const stageReady = new Set<'ships' | 'creatures'>()

export function directStage(i: Omit<StageInput, 'sinceSector'>): void {
  if (i.sectorId !== clock.sector) {
    clock.sector = i.sectorId
    clock.since = i.t
  }
  if (stage.piece) {
    const over = i.t - stage.t0 > PIECES[stage.piece].dur
    // 驗收／debug 指定了下一場：現在這一場直接收掉
    if (over || i.blocked || stage.request) {
      stage.piece = null
      stage.lastEnd = i.t
      stage.visible = 0
    }
    return
  }
  const forced = stage.request
  const id = forced ?? i.sectorId
  if (!stageReady.has(PIECES[id].pack)) return
  if (forced && i.blocked) return
  stage.request = null
  if (forced || canStartPiece(stage, { ...i, sinceSector: i.t - clock.since })) {
    stage.piece = id
    stage.t0 = i.t
    stage.played[id] = i.t
  }
}

/* ───────────────────────── 路徑（相機 local：x 右、y 上、−z 前；w／h＝該深度的半個畫面） ─────────────────────────
 * out[2] 是相對「相機前方 depth 個單位」那個平面的前後位移（正＝往相機／相機後面）。 */

/**
 * 每一場第 i 個演員在進度 u（0…1）的位置。side＝天體那一側（面板在另一側）。
 * 回傳寫進 out（相機 local）。純函式：同一個 (id, i, u) 永遠同一個位置，位置對 u 連續。
 */
export function piecePath(out: Out3, id: PieceId, i: number, u: number, side: 1 | -1, w: number, h: number): Out3 {
  switch (id) {
    case 'launch': {
      // 三機 V 字：從後上方進來、壓低掠過平台、往前拉高離開
      const col = i === 0 ? 0 : i === 1 ? -1 : 1
      const row = i === 0 ? 0 : 1
      out[0] = side * w * 0.45 + col * 1.6
      out[1] = h * (0.75 - 0.5 * Math.sin(u * Math.PI)) - row * 0.3
      out[2] = 30 - u * 95 + row * 2.2
      return out
    }
    case 'origin': {
      // 殖民船：很遠（深度 ~70），從天體那一側的下緣慢慢升起、斜斜橫過上半部
      out[0] = side * w * (1.05 - 0.75 * u)
      out[1] = h * (-0.75 + 1.25 * smooth(u * 1.15))
      out[2] = -1
      return out
    }
    case 'trail':
    case 'signal': {
      // 船隊：0–4 是貨船（一路縱隊，稍微梯形），5–6 是兩側護航的偵察機。從頭頂後方超過去、往前方遠處走
      const escort = i >= 5
      const row = escort ? (i - 5) * 2.4 + 0.8 : i
      const lag = row * 0.085
      const v = Math.max(0, u * 1.25 - lag)
      out[0] = side * w * (0.75 - 0.45 * v) + (escort ? (i === 5 ? -1 : 1) * 5.5 : (i % 2) * 1.6)
      out[1] = h * (0.95 - 0.5 * v) + (escort ? 2.2 : 0)
      out[2] = 42 - v * (id === 'signal' ? 105 : 125)
      return out
    }
    case 'constellation': {
      // 星鯨：從天體那一側的畫面外游進來，沿著上緣游，再往上離開（深度 ~26）
      out[0] = side * w * (1.5 - 1.3 * u)
      // MW-31：走畫面上緣、離遠一點，不從技能星圖中間壓過去
      out[1] = h * (0.62 + 0.12 * Math.sin(u * Math.PI) + 0.9 * Math.max(0, u - 0.6))
      out[2] = -4 * Math.sin(u * Math.PI)
      return out
    }
    case 'works': {
      // 五機 V 字：從天體那一側的後方衝進來、一個弧線穿到前方
      const col = i === 0 ? 0 : (i % 2 === 1 ? -1 : 1) * Math.ceil(i / 2)
      const row = Math.ceil(i / 2)
      out[0] = side * w * (1.1 - 0.75 * u) + col * 1.25
      out[1] = h * (0.55 - 0.3 * Math.sin(u * Math.PI)) - row * 0.25
      out[2] = 30 - u * 135 + row * 1.8
      return out
    }
    case 'belt': {
      // 水母群：從 IRIS 後面慢慢升到上緣（每隻的高度、遠近不同）
      const n = PIECE_CAST.belt.count
      const ang = (i / n) * Math.PI * 3 + 0.4
      const r = 0.42 + 0.22 * ((i * 7) % 5) * 0.25
      out[0] = side * w * 0.5 + Math.cos(ang) * w * r
      out[1] = h * (-1.25 + 2.5 * u) + Math.sin(i * 2.1) * h * 0.35
      out[2] = Math.sin(ang) * 2.6 - ((i * 5) % 3) * 0.9
      return out
    }
  }
}

/** 每一場有幾個演員、在哪個深度（相機前方幾個單位；w／h 用這個深度算） */
export const PIECE_CAST: Record<PieceId, { count: number; depth: number }> = {
  launch: { count: 3, depth: 22 },
  origin: { count: 1, depth: 72 },
  trail: { count: 7, depth: 30 },
  constellation: { count: 1, depth: 26 },
  works: { count: 5, depth: 20 },
  // MW-31：12 → 5，小行星帶的主角是石頭
  belt: { count: 5, depth: 16 },
  signal: { count: 6, depth: 30 },
}
