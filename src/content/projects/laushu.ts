/**
 * Laushu 雲端記帳事務所（archive）。事實來源：docs/redesign/projects/laushu/facts.md。
 */
import type { Project } from '../schema'

export const laushu: Project = {
  slug: 'laushu',
  tier: 'archive',
  order: 30,
  status: 'ready',
  title: { zh: "Laushu 雲端記帳事務所", en: "Laushu: Cloud Platform for Accounting Firms" },
  tagline: { zh: "會計師事務所的雲端作業平台：勞報單、收款對帳、線上開公司", en: "Cloud workspace for accounting firms: labor reports, reconciliation, company setup" },
  category: 'saas',
  period: { start: '2025-07', end: '2026-09' },
  experienceId: 'beardo',
  role: { zh: "全端工程師（技術夥伴）", en: "Full-stack Engineer (technical partner)" },
  responsibilities: [
    { zh: "Vue 3 → React monorepo 遷移與設計系統重構", en: "Vue 3 → React monorepo migration and design-system rebuild" },
    { zh: "NestJS 後端與事務所、公司客戶、員工端前端", en: "NestJS backend plus the firm, client-company and worker front ends" },
  ],
  stack: ['React', 'Vue', 'TypeScript', 'NestJS', 'TypeORM', 'MySQL', 'AWS S3'],
  metrics: [],
  highlights: [
    { zh: "四個前端收斂成一個 React monorepo，共用 UI 與表單套件", en: "Four front ends consolidated into one React monorepo with shared UI and form packages" },
    { zh: "後端約 60 個功能模組", en: "Around 60 backend feature modules" },
  ],
  links: [
    { kind: 'site', label: { zh: "官網", en: "Website" }, href: 'https://laushu.app/' },
  ],
  disclosure: 'public',
}
