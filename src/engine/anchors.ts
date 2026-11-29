/**
 * 天體在螢幕上的位置（px）。3D 場景每幀寫入，DOM 端用 useBodyAnchor 讀（HUD 引線、case study 展開起點）。
 * static tier 沒有 3D：值是 null，呼叫端要有不靠它的版面。
 */
import type { BodyId } from '../content/schema'

export interface ScreenAnchor {
  x: number
  y: number
  /** 螢幕上的半徑（px） */
  r: number
  /** 在鏡頭前、畫面內 */
  visible: boolean
}

export type AnchorId = BodyId | 'guide'

const anchors = new Map<AnchorId, ScreenAnchor>()

export const anchorStore = {
  get: (id: AnchorId): ScreenAnchor | null => anchors.get(id) ?? null,
  /** 場景寫入（重用同一個物件，不配置記憶體） */
  write(id: AnchorId, x: number, y: number, r: number, visible: boolean) {
    const a = anchors.get(id)
    if (a) {
      a.x = x
      a.y = y
      a.r = r
      a.visible = visible
    } else {
      anchors.set(id, { x, y, r, visible })
    }
  },
  clear: () => anchors.clear(),
}
