/**
 * Hanaline 實境解謎設計平台（archive）。事實來源：docs/redesign/projects/hanaline/facts.md。
 */
import type { Project } from '../schema'

export const hanaline: Project = {
  slug: 'hanaline',
  tier: 'archive',
  order: 60,
  status: 'ready',
  title: { zh: "Hanaline 實境解謎設計平台", en: "Hanaline Location-based Puzzle Builder" },
  tagline: { zh: "用節點流程編輯器做出實境解謎與語音導覽", en: "A node-based editor for location-based puzzles and audio walking tours" },
  category: 'platform',
  period: { start: '2025-06', end: '2025-11' },
  experienceId: 'beardo',
  role: { zh: "全端工程師（技術夥伴）", en: "Full-stack Engineer (technical partner)" },
  responsibilities: [
    { zh: "語音導覽模組、文字轉語音、遊戲預覽", en: "Audio-guide module, text-to-speech and game preview" },
    { zh: "節點複製貼上、作品節點、前端多語系", en: "Node copy/paste, artwork nodes and frontend i18n" },
  ],
  stack: ['React', 'React Flow', 'TypeScript', 'NestJS', 'MySQL', 'Google Cloud TTS'],
  metrics: [],
  highlights: [
    { zh: "為節點編輯器加上語音導覽與文字轉語音", en: "Added audio tours and text-to-speech to the node editor" },
    { zh: "遊戲預覽與整套複製", en: "Game preview and full-game duplication" },
  ],
  links: [
    { kind: 'site', label: { zh: "創作者後台", en: "Creator site" }, href: 'https://hanaline.net/creator/login' },
  ],
  disclosure: 'public',
}
