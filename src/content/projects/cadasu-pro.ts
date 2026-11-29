/**
 * 範例資料（MW-1 寫的格式示範）。
 * MW-5：照 docs/redesign/projects/cadasu-pro/facts.md 改寫全部文字與數字後把 status 改成 'ready'。
 * 這裡的敘述只到「產品類型」的程度，數字一律 confirmed: false，不要直接上線。
 */
import type { Project } from '../schema'

export const cadasuPro: Project = {
  slug: 'cadasu-pro',
  tier: 'featured',
  order: 10,
  status: 'draft',
  title: { zh: 'CADASU Pro', en: 'CADASU Pro' },
  tagline: {
    zh: '（待 MW-5）一句話定位：給誰、解決什麼',
    en: '(MW-5) One-line positioning: for whom, solving what',
  },
  category: 'desktop',
  system: 'cadasu',
  period: { start: '2026', end: 'present' },
  role: { zh: '（待 MW-5）角色', en: '(MW-5) Role' },
  responsibilities: [
    { zh: '（待 MW-5）負責範圍 1', en: '(MW-5) Responsibility 1' },
    { zh: '（待 MW-5）負責範圍 2', en: '(MW-5) Responsibility 2' },
  ],
  stack: ['Electron', 'React', 'TypeScript', 'Python', 'FastAPI'],
  metrics: [
    {
      value: '',
      label: { zh: '（待確認）規模數字', en: '(TBC) scale metric' },
      source: 'docs/redesign/projects/cadasu-pro/facts.md',
      confirmed: false,
    },
  ],
  story: {
    problem: { zh: '（待 MW-5）背景與問題', en: '(MW-5) Background and problem' },
    approach: [
      {
        title: { zh: '（待 MW-5）做法 1', en: '(MW-5) Approach 1' },
        body: { zh: '兩三句說明。', en: 'Two or three sentences.' },
        mediaId: 'chat-drawing',
      },
      {
        title: { zh: '（待 MW-5）做法 2', en: '(MW-5) Approach 2' },
        body: { zh: '兩三句說明。', en: 'Two or three sentences.' },
      },
    ],
    outcome: [{ zh: '（待 MW-5）成果', en: '(MW-5) Outcome' }],
  },
  highlights: [{ zh: '（待 MW-5）HUD 摘要', en: '(MW-5) HUD summary' }],
  links: [],
  disclosure: 'masked',
  body: 'planet-cadasu-pro',
  accent: '#3DE8FF',
}
