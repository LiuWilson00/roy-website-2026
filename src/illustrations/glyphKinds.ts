/** 小行星帶的小插圖：哪個專案用哪一種線框（不 import React，可單元測試） */
import type { Project } from '../content/schema'
import type { GlyphKind } from './glyphs'

const BY_SLUG: Record<string, GlyphKind> = {
  'game-platform-a': 'lobby',
  'game-center': 'lobby',
  'crypto-exchange': 'chart',
  'sports-data-platform': 'chart',
  'realtime-chat': 'chat',
  'admin-console': 'dashboard',
  hr: 'dashboard',
  'customs-forms': 'form',
  'bocchi-rock': 'chat',
  tianwei: 'page',
  icybox: 'page',
  better2025: 'page',
}

const BY_CATEGORY: Partial<Record<Project['category'], GlyphKind>> = {
  web: 'page',
  campaign: 'page',
  internal: 'dashboard',
  saas: 'dashboard',
  ai: 'chat',
  desktop: 'form',
  mobile: 'lobby',
}

export const glyphKindOf = (p: Pick<Project, 'slug' | 'category'>): GlyphKind =>
  BY_SLUG[p.slug] ?? BY_CATEGORY[p.category] ?? 'nodes'
