/**
 * HUD 引線的幾何（MW-14）：從卡片朝星球那一側的邊拉一小段直線（stub），再折向星球邊緣上的錨點。
 * 純函式，座標都是同一個平面上的 px。
 */
export interface Rect {
  left: number
  top: number
  right: number
  bottom: number
}

export interface Leader {
  /** 卡片邊上的起點 → 折點 → 星球邊緣 */
  d: string
  start: { x: number; y: number }
  end: { x: number; y: number }
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, Math.min(min, max)), Math.max(min, max))
const round = (v: number) => Math.round(v * 2) / 2

/** 起點離卡片角落至少多遠（避開切角） */
const INSET = 24
/** 星球邊緣離折點不到這麼近就不畫（星球已經貼著卡片） */
const MIN_GAP = 12

export function leaderPath(card: Rect, planet: { x: number; y: number; r: number }, stub = 28): Leader | null {
  const { x, y } = planet
  const r = Math.max(6, planet.r)
  let sx: number
  let sy: number
  let ex: number
  let ey: number
  if (x > card.right || x < card.left) {
    // 星球在卡片左右：從側邊出去
    const dir = x > card.right ? 1 : -1
    sx = dir === 1 ? card.right : card.left
    sy = clamp(y, card.top + INSET, card.bottom - INSET)
    ex = sx + dir * stub
    ey = sy
  } else if (y < card.top || y > card.bottom) {
    // 星球在卡片上下（手機：卡片在下、星球在上）
    const dir = y > card.bottom ? 1 : -1
    sy = dir === 1 ? card.bottom : card.top
    sx = clamp(x, card.left + INSET, card.right - INSET)
    ex = sx
    ey = sy + dir * stub
  } else {
    return null // 星球中心被卡片蓋住
  }
  const dx = ex - x
  const dy = ey - y
  const dist = Math.hypot(dx, dy)
  if (dist < r + MIN_GAP) return null
  const endX = x + (dx / dist) * r
  const endY = y + (dy / dist) * r
  return {
    d: `M${round(sx)},${round(sy)} L${round(ex)},${round(ey)} L${round(endX)},${round(endY)}`,
    start: { x: round(sx), y: round(sy) },
    end: { x: round(endX), y: round(endY) },
  }
}
