/**
 * 政府機關差勤系統（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/hr/facts.md
 * 沒有可用的截圖，只交插圖說明（MW-6 畫）。
 */
import type { ProjectMedia } from '../schema'

export const hrMedia: ProjectMedia = {
  slug: 'hr',
  items: [],
  needsIllustration: true,
  illustrationBrief:
    '一張請假申請單的線框（上半是欄位格、下半是簽核流程表），旁邊把簽核流程畫成四個串連的節點（填表 → 代理 → 主管 → 人事），已完成的節點打勾、進行中的節點脈動。右側小月曆標出請假區間。不出現機關名稱與人名。',
}
