/**
 * Icybox 品牌官網與後台（archive）。事實來源：docs/redesign/projects/icybox/facts.md。
 */
import type { Project } from '../schema'

export const icybox: Project = {
  slug: 'icybox',
  tier: 'archive',
  order: 130,
  status: 'ready',
  title: { zh: "Icybox 品牌官網與後台", en: "Icybox Brand Site & CMS" },
  tagline: { zh: "德國電腦週邊品牌的多語系官網與產品管理後台", en: "Multilingual site and product CMS for a German PC-accessories brand" },
  category: 'web',
  period: { start: '2023-11', end: '2024-11' },
  experienceId: 'aiboda',
  role: { zh: "資深全端工程師", en: "Senior Full-stack Engineer" },
  responsibilities: [
    { zh: "接手既有 Laravel 系統：維護、漸進式重構與新功能", en: "Took over a Laravel system: maintenance, incremental refactoring and new features" },
    { zh: "團隊規範、GitFlow、DevOps 與 LLM 資料管線", en: "Team conventions, GitFlow, DevOps and an LLM data pipeline" },
  ],
  stack: ['Laravel', 'PHP', 'MySQL', 'Vue', 'React', 'AWS S3', 'Python'],
  metrics: [],
  highlights: [
    { zh: "後端 repo 一半以上的 commit 由我提交", en: "Authored over half of the backend repo's commits" },
    { zh: "用 LLM 管線轉換舊有產品資料", en: "Used an LLM pipeline to migrate legacy product data" },
  ],
  links: [],
  disclosure: 'masked',
}
