/** 解鎖 id → 名稱（通知與收集冊共用） */
import { GLOWS, PAINTS, PARTS } from '../catalog'
import type { Localized, UnlockId } from '../types'

export function unlockName(id: UnlockId): Localized {
  const [kind, value] = id.split(':') as [string, string]
  if (kind === 'paint') return PAINTS.find((p) => p.id === value)?.name ?? { zh: value, en: value }
  if (kind === 'trail') return GLOWS.find((g) => g.id === value)?.name ?? { zh: value, en: value }
  return PARTS.find((p) => p.slot === kind && p.id === value)?.name ?? { zh: value, en: value }
}
