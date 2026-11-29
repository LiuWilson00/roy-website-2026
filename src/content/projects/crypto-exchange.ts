/**
 * 虛擬貨幣交易平台（archive）。事實來源：docs/redesign/projects/crypto-exchange/facts.md。
 * 博弈類或其周邊：anonymous——代稱、只用插圖、不放連結。
 */
import type { Project } from '../schema'

export const cryptoExchange: Project = {
  slug: 'crypto-exchange',
  tier: 'archive',
  order: 220,
  status: 'ready',
  title: { zh: "虛擬貨幣交易平台", en: "Crypto Trading Platform" },
  tagline: { zh: "現貨與合約交易的網頁與手機介面", en: "Web and mobile trading UI for spot and futures" },
  category: 'igaming',
  period: { start: '2020-05', end: '2022-12' },
  experienceId: 'poyue',
  role: { zh: "前端開發", en: "Frontend development" },
  responsibilities: [
    { zh: "交易介面前端", en: "Trading interface front end" },
  ],
  stack: ['React', 'Node.js', 'WebSocket'],
  metrics: [],
  highlights: [
    { zh: "WebSocket 即時行情與掛單簿", en: "Real-time prices and order book over WebSocket" },
    { zh: "現貨＋不同槓桿倍率的合約下單介面", en: "Spot plus leveraged futures order entry" },
  ],
  links: [],
  disclosure: 'anonymous',
}
