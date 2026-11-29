/**
 * 海關表單產製系統（archive）。事實來源：docs/redesign/projects/customs-forms/facts.md。
 */
import type { Project } from '../schema'

export const customsForms: Project = {
  slug: 'customs-forms',
  tier: 'archive',
  order: 140,
  status: 'ready',
  title: { zh: "海關表單產製系統", en: "Customs Form Generator" },
  tagline: { zh: "用 NLP 把品名自動歸類，產出不同格式的海關表單", en: "NLP classifies item descriptions and generates customs forms in multiple formats" },
  category: 'desktop',
  period: { start: '2023', end: '2023' },
  role: { zh: "開發者", en: "Developer" },
  responsibilities: [
    { zh: "桌面程式與表單產製", en: "Desktop app and form generation" },
  ],
  stack: ['Electron', 'TypeScript'],
  metrics: [],
  highlights: [
    { zh: "自然語言品名自動歸到指定類別", en: "Free-text item names mapped to required categories automatically" },
    { zh: "一份資料產出多種海關表單格式", en: "One dataset, many customs form formats" },
  ],
  links: [],
  disclosure: 'masked',
}
