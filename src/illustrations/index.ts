/**
 * 作品插圖的入口（MW-6）。全部 lazy：插圖不進首屏。
 * - themeIllustrations[slug]：featured 專案的主題插圖（藍圖線稿，1600×1000）
 * - ArchDiagram＋archSpecs[slug]：架構圖（資料驅動）
 * - BeltIllustration：小行星帶每個舊專案的專屬插圖（320×200，MW-15；沒畫的退回依類型的線框）
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { IllustrationProps } from './kit'

export type { IllustrationProps } from './kit'
export { glyphKindOf } from './glyphKinds'
export { BELT_ILLUSTRATED, hasBeltIllustration } from './belt/slugs'
export type { GlyphKind } from './glyphs'

export const themeIllustrations: Record<string, LazyExoticComponent<ComponentType<IllustrationProps>>> = {
  'cadasu-pro': lazy(() => import('./themes/cadasu-pro')),
  'cadasu-saas': lazy(() => import('./themes/cadasu-saas')),
  ghost: lazy(() => import('./themes/ghost')),
  'ceg-community': lazy(() => import('./themes/ceg-community')),
  shangliu: lazy(() => import('./themes/shangliu')),
  laushu: lazy(() => import('./themes/laushu')),
  virsody: lazy(() => import('./themes/virsody')),
  hypelink: lazy(() => import('./themes/hypelink')),
  'window-seat': lazy(() => import('./themes/window-seat')),
}

export const BeltIllustration = lazy(() => import('./belt'))
