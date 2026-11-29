/**
 * 即時聊天系統（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/realtime-chat/facts.md
 * 沒有可用的截圖，只交插圖說明（MW-6 畫）。
 */
import type { ProjectMedia } from '../schema'

export const realtimeChatMedia: ProjectMedia = {
  slug: 'realtime-chat',
  items: [],
  needsIllustration: true,
  illustrationBrief:
    '中央一個聊天視窗線框（左側群組列表、右側訊息氣泡，其中一則是圖片佔位），視窗上方浮著一個管理選單（禁言／踢出／設管理員的三個小圖示）。視窗後方三個不同外型的產品方塊各拉一條虛線到同一個「Chat Service」節點，表示一個服務接多個產品。不出現品牌與真實訊息內容。',
}
