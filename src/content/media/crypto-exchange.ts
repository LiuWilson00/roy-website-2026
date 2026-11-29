/**
 * 虛擬貨幣交易所（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/crypto-exchange/facts.md
 * 沒有可用的截圖，只交插圖說明（MW-6 畫）。
 */
import type { ProjectMedia } from '../schema'

export const cryptoExchangeMedia: ProjectMedia = {
  slug: 'crypto-exchange',
  items: [],
  needsIllustration: true,
  illustrationBrief:
    '交易介面線框：左邊一張 K 線圖（只有蠟燭外框與一條均線），中間掛單簿（兩疊長短不一的橫條），右邊下單面板（買／賣兩個分頁、數量滑桿、槓桿倍率刻度）。K 線最右邊一根在脈動，表示即時推送；一條虛線從「WS」節點連到圖表。不出現幣種名稱、交易所品牌與金額。',
}
