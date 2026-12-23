/** 星圖尾光最長幾 px */
export const TAIL_MAX = 28

/**
 * 星圖亮點的尾光長度（px，正負＝移動方向）。跟著每幀位移平滑變化，停下來幾幀內歸零。
 * 回傳值跟 `prev` 相同時，呼叫端可以不寫 DOM。
 */
export function tailLength(prev: number, dy: number): number {
  const target = Math.max(-TAIL_MAX, Math.min(TAIL_MAX, dy * 24))
  const next = prev + (target - prev) * 0.22
  return target === 0 && Math.abs(next) < 0.3 ? 0 : next
}
