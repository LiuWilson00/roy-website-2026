/**
 * 月半烘焙 線上預購系統（archive）。事實來源：docs/redesign/projects/moonhalf/facts.md。
 * 店名能否公開、是否正式營運、AI 協作怎麼描述：待確認（content-todo）
 */
import type { Project } from '../schema'

export const moonhalf: Project = {
  slug: 'moonhalf',
  tier: 'archive',
  order: 10,
  status: 'ready',
  title: { zh: "月半烘焙 線上預購系統", en: "MoonHalf Bakery Pre-order Shop" },
  tagline: { zh: "小烘焙店的預購電商：出爐梯次、分批出貨、匯款對帳", en: "Pre-order shop for a small bakery: bake slots, split shipments, transfer checks" },
  category: 'web',
  period: { start: '2026-08', end: '2026-11' },
  role: { zh: "獨立開發（設計、前後台、測試、部署）", en: "Solo developer (design, storefront, admin, tests, deployment)" },
  responsibilities: [
    { zh: "系統設計文件與 13 則技術決策紀錄", en: "System design docs and 13 architecture decision records" },
    { zh: "前台商店、後台管理、訂單與出貨雙狀態機", en: "Storefront, admin, and order/shipment state machines" },
    { zh: "測試與 8 道關卡的 CI", en: "Tests and an 8-stage CI pipeline" },
  ],
  stack: ['Next.js', 'React', 'TypeScript', 'Prisma', 'PostgreSQL', 'Auth.js', 'Cloudflare R2', 'Vitest'],
  metrics: [],
  highlights: [
    { zh: "一張購物車跨多個出爐日，自動拆批次、只匯一次款", en: "One cart across bake dates, auto-split into shipments with a single transfer" },
    { zh: "條件式 UPDATE 扣名額防超賣，逾期未匯款自動回補", en: "Conditional UPDATEs prevent overselling; unpaid orders expire and release stock" },
    { zh: "後台匯款審核佇列，鍵盤一鍵核准", en: "Keyboard-driven payment review queue in the admin" },
  ],
  links: [],
  disclosure: 'masked',
}
