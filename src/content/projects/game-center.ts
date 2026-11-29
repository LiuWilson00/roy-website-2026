/**
 * 即時互動遊戲站（archive）。事實來源：docs/redesign/projects/game-center/facts.md。
 * 博弈類或其周邊：anonymous——代稱、只用插圖、不放連結。
 */
import type { Project } from '../schema'

export const gameCenter: Project = {
  slug: 'game-center',
  tier: 'archive',
  order: 210,
  status: 'ready',
  title: { zh: "即時互動遊戲站", en: "Real-time Game Hub" },
  tagline: { zh: "單一帳號玩遍多款即時互動遊戲的綜合站台", en: "One account across a hub of real-time interactive games" },
  category: 'igaming',
  period: { start: '2020-05', end: '2022-12' },
  experienceId: 'poyue',
  role: { zh: "前端主管", en: "Frontend Team Lead" },
  responsibilities: [
    { zh: "規劃與開發多款即時互動遊戲，帶領前端團隊", en: "Planned and built multiple real-time games while leading the frontend team" },
  ],
  stack: ['React', 'Canvas', 'WebSocket'],
  metrics: [],
  highlights: [
    { zh: "共用帳號與遊戲幣，遊戲以獨立服務接入不同平台", en: "Shared account and currency; each game plugs into platforms as its own service" },
    { zh: "Canvas 繪製、WebSocket 即時同步", en: "Canvas rendering with WebSocket real-time sync" },
  ],
  links: [],
  disclosure: 'anonymous',
}
