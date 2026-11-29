/**
 * 海關表單產製系統（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/customs-forms/facts.md
 * 沒有可用的截圖，只交插圖說明（MW-6 畫）。
 */
import type { ProjectMedia } from '../schema'

export const customsFormsMedia: ProjectMedia = {
  slug: 'customs-forms',
  items: [],
  needsIllustration: true,
  illustrationBrief:
    '左邊一張雜亂的來源表格（幾列手寫感的品名文字），中間一個標著「NLP」的等角方塊（裡面是幾層節點連線），右邊展開成兩三張整齊的表單線框（欄位對齊、格式各不同）。品名 → 類別的對應用虛線一條條拉過去，其中一條用洋紅強調。不出現任何公司名或真實品名。',
}
