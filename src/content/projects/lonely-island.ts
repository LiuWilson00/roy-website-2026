/**
 * Lonely Island 活動網站（archive）。事實來源：docs/redesign/projects/lonely-island/facts.md。
 */
import type { Project } from '../schema'

export const lonelyIsland: Project = {
  slug: 'lonely-island',
  tier: 'archive',
  order: 90,
  status: 'ready',
  title: { zh: "Lonely Island 活動網站", en: "Lonely Island Event Site" },
  tagline: { zh: "一日創作者聚會的活動官網與個人化邀請卡", en: "Event site and personalised invitations for a one-day creators' meetup" },
  category: 'campaign',
  period: { start: '2024-06', end: '2024-08' },
  role: { zh: "獨立開發", en: "Solo developer" },
  responsibilities: [
    { zh: "切版、RWD、邀請卡頁與部署", en: "UI build, responsive layout, invitation pages and deployment" },
  ],
  stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
  metrics: [],
  highlights: [
    { zh: "每位受邀者一頁專屬邀請卡，分享預覽動態產生", en: "A personal invitation page per guest, with dynamic share previews" },
    { zh: "手機優先的插畫主視覺", en: "Mobile-first illustrated key visual" },
  ],
  links: [],
  disclosure: 'public',
}
