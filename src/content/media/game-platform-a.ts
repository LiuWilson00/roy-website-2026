/**
 * 線上遊戲平台 A（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/game-platform-a/facts.md
 * 沒有可用的截圖，只交插圖說明（MW-6 畫）。
 */
import type { ProjectMedia } from '../schema'

export const gamePlatformAMedia: ProjectMedia = {
  slug: 'game-platform-a',
  items: [],
  needsIllustration: true,
  illustrationBrief:
    '不出現任何品牌、遊戲名稱或下注元素。畫一個抽象的「遊戲大廳」線框：3×2 的遊戲卡片格（每格只是幾何圖形：骰子外框、圓盤、方塊堆），其中一格放大成 canvas 視窗，裡面是粒子與幾何動畫；視窗下方一條 WebSocket 心跳線（穩定的脈衝）連到伺服器節點，旁邊標註 fps 與延遲的尺寸標註線。',
}
