/**
 * 即時聊天服務（archive）。事實來源：docs/redesign/projects/realtime-chat/facts.md。
 * 博弈類或其周邊：anonymous——代稱、只用插圖、不放連結。
 */
import type { Project } from '../schema'

export const realtimeChat: Project = {
  slug: 'realtime-chat',
  tier: 'archive',
  order: 240,
  status: 'ready',
  title: { zh: "即時聊天服務", en: "Real-time Chat Service" },
  tagline: { zh: "以獨立服務掛進多個產品的跨平台聊天與客服系統", en: "A cross-platform chat and support service that plugs into multiple products" },
  category: 'igaming',
  period: { start: '2020-05', end: '2022-12' },
  experienceId: 'poyue',
  role: { zh: "規劃與開發", en: "Design and development" },
  responsibilities: [
    { zh: "聊天服務規劃與網頁／App 前端", en: "Service design plus web and app front ends" },
  ],
  stack: ['React', 'React Native', 'WebSocket'],
  metrics: [],
  highlights: [
    { zh: "低耦合：一個聊天服務接進多個產品", en: "Loosely coupled: one chat service for many products" },
    { zh: "群組管理全套：禁言、踢出、黑名單、管理員", en: "Full moderation: mute, kick, block lists and admins" },
  ],
  links: [],
  disclosure: 'anonymous',
}
