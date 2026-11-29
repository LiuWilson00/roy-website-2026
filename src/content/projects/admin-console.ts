/**
 * 共用管理後台框架（archive）。事實來源：docs/redesign/projects/admin-console/facts.md。
 * 博弈類或其周邊：anonymous——代稱、只用插圖、不放連結。
 */
import type { Project } from '../schema'

export const adminConsole: Project = {
  slug: 'admin-console',
  tier: 'archive',
  order: 250,
  status: 'ready',
  title: { zh: "共用管理後台框架", en: "Shared Admin Console Framework" },
  tagline: { zh: "照樣板快速長出新模組的共用後台框架", en: "A shared admin framework that grows new modules from templates" },
  category: 'igaming',
  period: { start: '2021', end: '2021' },
  experienceId: 'poyue',
  role: { zh: "前端框架建置", en: "Frontend framework build-out" },
  responsibilities: [
    { zh: "後台框架與前端開發流程建置", en: "Admin framework and frontend workflow setup" },
  ],
  stack: ['Vue', 'Node.js', 'MySQL'],
  metrics: [],
  highlights: [
    { zh: "新功能照樣板擴充，操作一致", en: "New features follow one template for a consistent UI" },
    { zh: "查詢、匯出、權限、多語一應俱全", en: "Search, export, permissions and i18n built in" },
  ],
  links: [],
  disclosure: 'anonymous',
}
