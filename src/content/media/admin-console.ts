/**
 * 數據管理後台（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/admin-console/facts.md
 * 沒有可用的截圖，只交插圖說明（MW-6 畫）。
 */
import type { ProjectMedia } from '../schema'

export const adminConsoleMedia: ProjectMedia = {
  slug: 'admin-console',
  items: [],
  needsIllustration: true,
  illustrationBrief:
    '後台骨架線框：左側可收合的選單樹、上方一列查詢條件欄位、主區是一張資料表格（幾列佔位橫線、狀態圓點、右側操作連結）。右上角「＋新增」按鈕拉出一個模組樣板的爆炸圖（表單＋表格＋權限三片），表示用樣板快速長出新模組。欄位名稱一律用中性字（ID、名稱、狀態、時間），不出現會員、餘額等字樣。',
}
