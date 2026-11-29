/** IRIS 特效的純函式（不 import three，可單元測試）。MW-14。 */
import type { GuideMode } from '../guide'

/** 尾跡每秒噴幾顆：只有 cruise／boost 會噴，速度越快越多 */
export function emitRate(mode: GuideMode, velocity: number, warp: number): number {
  if (mode === 'boost') return 110 + Math.min(1, warp) * 40
  if (mode === 'cruise') return 30 + Math.min(1, Math.abs(velocity) / 80) * 80
  return 0
}

/**
 * 看游標：游標相對 IRIS 的螢幕位移（NDC，−2…2）→ 頭要偏多少（相機右／上方向的分量）。
 * 只是「微微」看過去：位移夾在 ±1、乘上 gain。
 */
export function cursorLean(cursorNdc: number, guideNdc: number, gain = 0.45): number {
  return Math.max(-1, Math.min(1, cursorNdc - guideNdc)) * gain
}
