/**
 * 運動數據平台（archive）。事實來源：docs/redesign/projects/sports-data-platform/facts.md。
 * 博弈類或其周邊：anonymous——代稱、只用插圖、不放連結。
 */
import type { Project } from '../schema'

export const sportsDataPlatform: Project = {
  slug: 'sports-data-platform',
  tier: 'archive',
  order: 230,
  status: 'ready',
  title: { zh: "運動數據平台", en: "Sports Data Platform" },
  tagline: { zh: "可換品牌的運動賽事數據平台，網頁與 App 同一套", en: "A white-label sports data platform — one codebase for web and app" },
  category: 'igaming',
  period: { start: '2020-12', end: '2022-04' },
  experienceId: 'poyue',
  role: { zh: "前端開發", en: "Frontend development" },
  responsibilities: [
    { zh: "網頁版開發與多品牌 iOS 原生殼", en: "Web app development and a multi-brand native iOS shell" },
  ],
  stack: ['React', 'React Native', 'Swift'],
  metrics: [],
  highlights: [
    { zh: "同一份程式組出多個品牌版本", en: "Multiple brand editions built from one codebase" },
    { zh: "網頁＋原生殼的跨平台交付", en: "Cross-platform delivery via web plus native shell" },
  ],
  links: [],
  disclosure: 'anonymous',
}
