/**
 * 螢幕禁區（LIFE.md §2.5）：居民不可以壓在面板上。純函式，不 import three。
 * 回傳「可見度」0…1：1＝完全可見、0＝完全在禁區內（alpha 0、不可點）；禁區邊緣 6% 內線性淡出。
 */

export const KEEP_OUT = {
  /** 橫式：面板那一側佔螢幕寬的比例（0–48% 或 52–100%） */
  panel: 0.48,
  /** 直式：螢幕下方多少比例是面板與抽屜 */
  drawer: 0.58,
  /** 進到禁區邊緣多少比例內開始淡出 */
  edge: 0.06,
} as const

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/**
 * @param ndcX 居民的螢幕位置（NDC，−1 左 … 1 右）
 * @param ndcY NDC，−1 下 … 1 上
 * @param side 天體在哪一側（1 右、−1 左）；面板在另一側
 * @param portrait 直式（寬高比 < 0.8）
 * @param hasStation 有站在場；換場中沒有禁區
 * @param overlay case study／機庫開著：全螢幕都是禁區
 */
export function keepOut(ndcX: number, ndcY: number, side: 1 | -1, portrait: boolean, hasStation: boolean, overlay = false): number {
  if (overlay) return 0
  if (!hasStation) return 1
  if (portrait) {
    // 由上往下的比例；下方 58% 是禁區
    const v = (1 - ndcY) / 2
    return clamp01((1 - KEEP_OUT.drawer - v) / KEEP_OUT.edge)
  }
  // 由左往右的比例；天體在右（side 1）→ 面板在左：0…48% 是禁區
  const u = (ndcX + 1) / 2
  const intoFree = side === 1 ? u - KEEP_OUT.panel : 1 - KEEP_OUT.panel - u
  return clamp01(intoFree / KEEP_OUT.edge)
}

/**
 * 直式的保險：DOM 實際量到的面板上緣（由上往下的比例）。有些站的卡片比 58% 高，照量到的為準。
 * 回傳可見度 0…1：居民在面板上緣以上才看得見，邊緣 6% 內淡出。
 */
export function aboveDrawer(ndcY: number, panelTop: number): number {
  const v = (1 - ndcY) / 2
  return clamp01((panelTop - v) / KEEP_OUT.edge)
}

/** 直式把 mid 層的定點居民搬進畫面上方的這一段（由上往下的比例）：上面是頂列，下面是面板／抽屜 */
export const PORTRAIT_BAND = { top: 0.1, bottom: 0.32, xMax: 0.8, margin: 0.07 } as const

/** 直式有站在場時，帶子的下緣跟著量到的面板上緣走（留 7% 的邊） */
export const bandBottom = (hasStation: boolean, panelTop: number): number =>
  hasStation ? Math.min(PORTRAIT_BAND.bottom, panelTop - PORTRAIT_BAND.margin) : PORTRAIT_BAND.bottom

/**
 * 直式：把原本的螢幕位置（NDC，可能在畫面外很遠）壓進上方的帶子裡。用 tanh 軟性壓縮：相對位置與動作保留、
 * 原本在畫面外的不會全部疊在邊上。bottom＝帶子下緣（由上往下的比例）。
 */
export function liftToBand(ndcX: number, ndcY: number, bottom: number, out: [number, number]): [number, number] {
  const lo = Math.max(PORTRAIT_BAND.top, bottom)
  const v = lo + (PORTRAIT_BAND.top - lo) * (0.5 + 0.5 * Math.tanh(ndcY * 0.8))
  out[0] = PORTRAIT_BAND.xMax * Math.tanh(ndcX * 0.45)
  out[1] = 1 - 2 * v
  return out
}

/**
 * MW-31：中景的居民離鏡頭太近就淡出（低面數模型貼臉會變成一大片色塊，還蓋住主角）。
 * near 以內完全看不見、far 以外完全看得見；大隻的（size＝命中半徑 × 縮放）要站得更遠。
 */
export function lensFade(depth: number, size: number): number {
  const near = 3 + size * 2
  const far = near + 4
  return clamp01((depth - near) / (far - near))
}
