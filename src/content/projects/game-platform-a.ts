/**
 * 範例資料：archive＋匿名（博弈類）的寫法示範。內容取自現有 resume.json 的「線上遊戲城」，
 * MW-5 照 facts.md 確認後改寫，或併進別的條目。
 */
import type { Project } from '../schema'

export const gamePlatformA: Project = {
  slug: 'game-platform-a',
  tier: 'archive',
  order: 10,
  status: 'draft',
  title: { zh: '線上遊戲平台 A', en: 'Online Game Platform A' },
  tagline: {
    zh: '多款自製即時遊戲的線上平台前端',
    en: 'Frontend for an online platform of in-house real-time games',
  },
  category: 'igaming',
  period: { start: '2023-11', end: '2026-01' },
  experienceId: 'yuntong',
  role: { zh: '資深前端工程師', en: 'Senior Frontend Engineer' },
  responsibilities: [
    { zh: '多款遊戲前端開發', en: 'Frontend development for multiple games' },
  ],
  stack: ['Next.js', 'React', 'RxJS', 'P5.js', 'Three.js'],
  metrics: [],
  highlights: [
    { zh: '多款遊戲前端開發與效能優化', en: 'Built and optimized frontends for multiple games' },
    { zh: '通信穩定性優化', en: 'Improved real-time communication stability' },
  ],
  links: [],
  disclosure: 'anonymous',
}
