/**
 * ICY BOX 品牌官網與後台（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/icybox/facts.md
 * 沒有可用的截圖，只交插圖說明（MW-6 畫）。
 */
import type { ProjectMedia } from '../schema'

export const icyboxMedia: ProjectMedia = {
  slug: 'icybox',
  items: [],
  needsIllustration: true,
  illustrationBrief:
    '左邊一份產品規格 PDF 的線稿（表格與一張擴充基座的外觀線框），中間是「LLM 抽取 → 複核 → 對照列舉值」三個串起來的節點，右邊落成一張整齊的規格表與多語欄位（EN／DE 兩欄）。底部一條細線表示「舊系統 → 新系統」逐段替換的重構進度條。不放品牌 logo。',
}
