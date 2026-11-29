/** IRIS 外觀的純函式（不 import three，可單元測試）。MW-22。 */
import type { GuidePaint } from '../../../engine/guide'

/** iris.glb／iris-parts.glb 裡跟著塗裝換色的材質名稱 */
export const PAINT_KEYS = ['Hull', 'Nacelle', 'Wing', 'Gunmetal'] as const
export type PaintKey = (typeof PAINT_KEYS)[number]

export interface FinishParams {
  /** 沒給＝用材質原本的值 */
  roughness?: number
  opacity?: number
  /** 同色 emissive 的強度 */
  emissive?: number
}

/**
 * 表面 → 材質參數（LIFE.md §4.3）。場景沒有環境貼圖，metal 不拉 metalness（會變黑），改成低粗糙度＋一點自發光。
 * blueprint 的邊線另外畫（EdgesGeometry），這裡只讓機身帶一點自發光，暗色的機身才看得出形狀。
 * 深色件（Gunmetal）不跟著變透明。
 */
export function finishParams(finish: GuidePaint['finish'], key: PaintKey): FinishParams {
  if (finish === 'ghost') return key === 'Gunmetal' ? {} : { opacity: 0.55, emissive: 0.35 }
  if (finish === 'metal') return { roughness: 0.25, emissive: 0.12 }
  if (finish === 'blueprint') return { emissive: 0.2 }
  return {}
}

/** 換裝動畫的縮放：t 0→1，從 0.6 以 back.out(1.6) 彈到 1（LIFE.md §4.2） */
export function swapScale(t: number): number {
  if (t >= 1) return 1
  if (t <= 0) return 0.6
  const s = 1.6
  const p = t - 1
  return 0.6 + 0.4 * (p * p * ((s + 1) * p + s) + 1)
}
