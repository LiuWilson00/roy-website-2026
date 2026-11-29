/** 有專屬插圖的舊專案（不 import React，可單元測試）。新增 archive 專案時在這裡加 slug，並在 belt/index.tsx 補上插圖。 */
export const BELT_ILLUSTRATED = [
  'moonhalf',
  'key-man',
  'educraft',
  'bocchi-rock',
  'hanaline',
  'tianwei',
  'better2025',
  'lonely-island',
  'mangachat',
  'authme',
  'icybox',
  'customs-forms',
  'hr',
  'game-platform-a',
  'game-center',
  'crypto-exchange',
  'sports-data-platform',
  'realtime-chat',
  'admin-console',
] as const

export type BeltIllustratedSlug = (typeof BELT_ILLUSTRATED)[number]

export const hasBeltIllustration = (slug: string): slug is BeltIllustratedSlug => (BELT_ILLUSTRATED as readonly string[]).includes(slug)
