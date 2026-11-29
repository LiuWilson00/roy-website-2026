/**
 * 田尾公路花園 觀光網站（archive）。事實來源：docs/redesign/projects/tianwei/facts.md。
 */
import type { Project } from '../schema'

export const tianwei: Project = {
  slug: 'tianwei',
  tier: 'archive',
  order: 70,
  status: 'ready',
  title: { zh: "田尾公路花園 觀光網站", en: "Tianwei Garden Tourism Site" },
  tagline: { zh: "鄉鎮觀光網站，附 AI 聊天測驗推薦植物與店家", en: "A town tourism site with an AI chat quiz that recommends plants and shops" },
  category: 'web',
  period: { start: '2025-08', end: '2025-12' },
  experienceId: 'beardo',
  role: { zh: "後端與後台獨立開發、前台協作", en: "Solo backend and CMS developer, co-developer on the front end" },
  responsibilities: [
    { zh: "NestJS 後端與 AI 聊天功能（含方案比較與規格）", en: "NestJS backend and the AI chat feature, including option analysis and spec" },
    { zh: "Next.js 內容管理後台", en: "Next.js content management console" },
  ],
  stack: ['Next.js', 'React', 'NestJS', 'TypeORM', 'MySQL', 'OpenAI API'],
  metrics: [],
  highlights: [
    { zh: "AI 聊天測驗推薦植物與在地店家", en: "AI chat quiz recommending plants and local shops" },
    { zh: "店家、文章、活動的內容後台", en: "CMS for shops, articles and events" },
  ],
  links: [],
  disclosure: 'public',
}
