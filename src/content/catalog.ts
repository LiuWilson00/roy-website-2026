/**
 * 作品摘要（星球 HUD 卡、小行星帶用）。works／belt 直接 import 這個檔。
 * 不從 './index' 再匯出：那樣入口 chunk 會跟著載這包（首屏 JS 預算，DESIGN.md §9.4）。
 */
import summaryJson from './generated/summary.json'
import type { MediaItem, Project } from './schema'
import type { ContentSummary } from './summary'

const summary = summaryJson as ContentSummary

export const projects: Project[] = summary.projects

const byOrder = (a: Project, b: Project) => a.order - b.order

export const featuredProjects: Project[] = projects.filter((p) => p.tier === 'featured').sort(byOrder)
export const archiveProjects: Project[] = projects.filter((p) => p.tier === 'archive').sort(byOrder)

export const getProject = (slug: string): Project | undefined => projects.find((p) => p.slug === slug)

/** 小行星帶摘要的封面圖；匿名專案或沒有素材的回 undefined（畫抽象線框） */
export const getCover = (slug: string): MediaItem | undefined => summary.covers[slug]

/** 畫面只顯示已確認的數字 */
export const confirmedMetrics = (p: Project) => p.metrics.filter((m) => m.confirmed)
