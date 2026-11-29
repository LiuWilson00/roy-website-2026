/**
 * 漫話日記（archive）。事實來源：docs/redesign/projects/mangachat/facts.md。
 */
import type { Project } from '../schema'

export const mangachat: Project = {
  slug: 'mangachat',
  tier: 'archive',
  order: 110,
  status: 'ready',
  title: { zh: "漫話日記", en: "MangaChat Diary" },
  tagline: { zh: "把文字變成漫畫的社群式視覺日記教育平台", en: "An educational social diary that turns writing into comics" },
  category: 'web',
  period: { start: '2024-11', end: '2025-06' },
  experienceId: 'beardo',
  role: { zh: "前端工程師", en: "Frontend Engineer" },
  responsibilities: [
    { zh: "前端功能開發", en: "Frontend feature development" },
  ],
  stack: ['Vue'],
  metrics: [],
  highlights: [
    { zh: "AI 把文字日記轉成漫畫格", en: "AI turns written diary entries into comic panels" },
  ],
  links: [],
  disclosure: 'public',
}
