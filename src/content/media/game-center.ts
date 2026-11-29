/**
 * 遊戲平台（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/game-center/facts.md
 * 沒有可用的截圖，只交插圖說明（MW-6 畫）。
 */
import type { ProjectMedia } from '../schema'

export const gameCenterMedia: ProjectMedia = {
  slug: 'game-center',
  items: [],
  needsIllustration: true,
  illustrationBrief:
    '手機外框裡的平台大廳線框：上方一個錢包膠囊（只有硬幣圖示與佔位橫線），下面 2×3 的遊戲入口格，每格是抽象幾何圖形。其中三格各拉一條虛線到外面三個獨立的等角方塊（遊戲服務），三個方塊再匯到同一個「帳號／錢包」節點。不出現彩票、下注、開獎等字樣與任何品牌。',
}
