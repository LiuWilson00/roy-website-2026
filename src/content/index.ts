/**
 * 內容的唯一入口。區域元件只從這裡 import，不要直接讀 projects/、media/ 或 resume.json。
 * 擁有者：MW-1（凍結）。
 */
import { media } from './media'
import { projects } from './projects'
import type { Project, ProjectMedia } from './schema'

export * from './schema'
export * from './voyage'
export { contact, coreValues, experience, skills } from './profile'
export { site } from './site'
export { media, projects }

const byOrder = (a: Project, b: Project) => a.order - b.order

export const featuredProjects: Project[] = projects.filter((p) => p.tier === 'featured').sort(byOrder)
export const archiveProjects: Project[] = projects.filter((p) => p.tier === 'archive').sort(byOrder)

const mediaBySlug = new Map<string, ProjectMedia>(media.map((m) => [m.slug, m]))

export const getProject = (slug: string): Project | undefined => projects.find((p) => p.slug === slug)

/** 沒有素材清單時回空清單（needsIllustration: true），畫面走插圖／佔位 */
export const getMedia = (slug: string): ProjectMedia =>
  mediaBySlug.get(slug) ?? { slug, items: [], needsIllustration: true, illustrationBrief: '（尚無素材）' }

/** 畫面只顯示已確認的數字 */
export const confirmedMetrics = (p: Project) => p.metrics.filter((m) => m.confirmed)
