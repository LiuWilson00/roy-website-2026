/**
 * 完整的作品內容（case study 長文、職責、全部數字、素材清單）。
 * **不要從首屏的程式 import**：只有 lazy 的 case study（src/sectors/works/CaseStudy.tsx）、
 * scripts 與測試可以用。首屏用 ./index 的摘要（見 ./summary.ts）。
 */
import { media } from './media'
import { projects } from './projects'
import type { Project, ProjectMedia } from './schema'

export { media, projects }

const byOrder = (a: Project, b: Project) => a.order - b.order

export const featuredProjects: Project[] = projects.filter((p) => p.tier === 'featured').sort(byOrder)
export const archiveProjects: Project[] = projects.filter((p) => p.tier === 'archive').sort(byOrder)

const mediaBySlug = new Map<string, ProjectMedia>(media.map((m) => [m.slug, m]))

export const getProject = (slug: string): Project | undefined => projects.find((p) => p.slug === slug)

/** 沒有素材清單時回空清單（needsIllustration: true），畫面走插圖／佔位 */
export const getMedia = (slug: string): ProjectMedia =>
  mediaBySlug.get(slug) ?? { slug, items: [], needsIllustration: true, illustrationBrief: '（尚無素材）' }
