/**
 * 首屏用的作品摘要：把 case study 長文、職責、數字出處與完整素材清單拿掉，
 * 只留星球 HUD 卡與小行星帶畫得到的欄位。完整資料在 ./full（跟 case study 一起 lazy 載入）。
 *
 * 產生：`npm run content:summary`（build 前會自動跑）→ ./generated/summary.json。
 * 這個檔不 import 任何內容，scripts 與測試都會用。
 */
import type { BodyId, MediaItem, Project, ProjectMedia } from './schema'

/** 引擎排站用的最小資料：featured 專案對哪顆星球、什麼顏色（首屏只帶這個） */
export interface PlanetRef {
  slug: string
  body: BodyId
  accent: string
}

export function planetsOf(projects: Project[]): PlanetRef[] {
  return projects
    .filter((p) => p.tier === 'featured' && p.body && p.accent)
    .sort((a, b) => a.order - b.order)
    .map((p) => ({ slug: p.slug, body: p.body!, accent: p.accent! }))
}

export interface ContentSummary {
  /** 型別仍是 Project，但 `story`／`audience`／`teamSize` 不帶、`responsibilities` 是空陣列、`metrics` 只留已確認的 */
  projects: Project[]
  /** 小行星帶摘要的封面圖；匿名專案或沒有素材的沒有 */
  covers: Record<string, MediaItem>
}

export function coverOf(project: Project, media: ProjectMedia | undefined): MediaItem | undefined {
  if (!media || project.disclosure === 'anonymous') return undefined
  return media.items.find((m) => m.id === media.coverId) ?? media.items.find((m) => m.kind === 'screenshot')
}

export function summarize(projects: Project[], media: ProjectMedia[]): ContentSummary {
  const mediaBySlug = new Map(media.map((m) => [m.slug, m]))
  const covers: Record<string, MediaItem> = {}
  const lite = projects.map((p): Project => {
    const cover = coverOf(p, mediaBySlug.get(p.slug))
    if (cover) {
      // 摘要只用到圖本身與 alt
      const { id, kind, src, poster, width, height, frame, alt, demoData } = cover
      covers[p.slug] = { id, kind, src, ...(poster ? { poster } : {}), width, height, frame, alt, demoData }
    }
    return {
      slug: p.slug,
      tier: p.tier,
      order: p.order,
      status: p.status,
      title: p.title,
      tagline: p.tagline,
      category: p.category,
      ...(p.system ? { system: p.system } : {}),
      period: p.period,
      ...(p.experienceId ? { experienceId: p.experienceId } : {}),
      role: p.role,
      responsibilities: [],
      stack: p.stack,
      metrics: p.metrics.filter((m) => m.confirmed).map(({ value, numeric, label, confirmed }) => ({
        value,
        ...(numeric === undefined ? {} : { numeric }),
        label,
        confirmed,
      })),
      // 首屏只顯示第一條（小行星帶摘要）
      highlights: p.highlights.slice(0, 1),
      links: p.links,
      disclosure: p.disclosure,
      ...(p.body ? { body: p.body } : {}),
      ...(p.accent ? { accent: p.accent } : {}),
    }
  })
  return { projects: lite, covers }
}
