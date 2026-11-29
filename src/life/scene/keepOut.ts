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
