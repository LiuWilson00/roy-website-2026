/**
 * 線上遊戲平台 A（archive）。事實來源：docs/redesign/projects/game-platform-a/facts.md。
 * 博弈類或其周邊：anonymous——代稱、只用插圖、不放連結。
 */
import type { Project } from '../schema'

export const gamePlatformA: Project = {
  slug: 'game-platform-a',
  tier: 'archive',
  order: 200,
  status: 'ready',
  title: { zh: "線上遊戲平台 A", en: "Online Game Platform A" },
  tagline: { zh: "多款自製即時遊戲的線上平台前端", en: "Front end for an online platform of in-house real-time games" },
  category: 'igaming',
  period: { start: '2023-11', end: '2026-01' },
  experienceId: 'yuntong',
  role: { zh: "資深前端工程師", en: "Senior Frontend Engineer" },
  responsibilities: [
    { zh: "多款遊戲前端開發", en: "Front ends for multiple games" },
  ],
  stack: ['Next.js', 'React', 'RxJS', 'P5.js', 'Three.js', 'GSAP'],
  metrics: [],
  highlights: [
    { zh: "多款即時遊戲的前端開發", en: "Built front ends for multiple real-time games" },
    { zh: "前端效能與連線穩定性優化", en: "Improved frontend performance and connection stability" },
  ],
  links: [],
  disclosure: 'anonymous',
}
