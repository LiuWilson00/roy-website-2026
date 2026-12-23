/**
 * MW-31：船不穿過天體。把一個世界座標推離所有實心天體（純函式，不 import three，有測試）。
 *
 * 只推 x／y、不動 z：船沿著 −Z 走，經過天體時自然繞一個弧。推的量從天體前後 REACH 倍半徑就開始、平滑變化，
 * 所以路徑是連續的；d' = √(d² + need²) 保留誰在內、誰在外的順序，編隊不會擠成一點。
 * 星雲（氣體）、小行星帶（空的）、航標（很小）、發射平台（平的）不算。
 */
import { BODY_ANCHORS } from '../../engine/galaxy'
import type { BodyId } from '../types'
import { smooth, type Out3 } from './behaviors'

const NOT_SOLID: readonly BodyId[] = ['nebula', 'asteroid-belt', 'beacon', 'launchpad']
/** 本體以外還佔多少（環帶行星的環、母星的大氣與雲、太空站的太陽能板與碟盤） */
const GIRTH: Partial<Record<BodyId, number>> = { 'planet-shangliu': 2.2, homeworld: 1.12, 'signal-station': 1.35 }
/** 天體前後幾倍半徑開始讓路 */
const REACH = 2.5

export const SOLIDS: readonly { id: BodyId; x: number; y: number; z: number; r: number }[] = (Object.keys(BODY_ANCHORS) as BodyId[])
  .filter((id) => !NOT_SOLID.includes(id))
  .map((id) => {
    const { pos, radius } = BODY_ANCHORS[id]
    return { id, x: pos[0], y: pos[1], z: pos[2], r: radius * (GIRTH[id] ?? 1.05) }
  })

/** pad＝船身的半徑（世界單位）。直接改 out */
export function steerClear(out: Out3, pad: number): Out3 {
  for (const s of SOLIDS) {
    const R = s.r + pad
    const near = 1 - Math.abs(out[2] - s.z) / (REACH * R)
    if (near <= 0) continue
    const need = R * smooth(near)
    const dx = out[0] - s.x
    const dy = out[1] - s.y
    const d = Math.hypot(dx, dy)
    if (d < 1e-4) {
      out[1] = s.y + need
      continue
    }
    const k = Math.sqrt(d * d + need * need) / d
    out[0] = s.x + dx * k
    out[1] = s.y + dy * k
  }
  return out
}
