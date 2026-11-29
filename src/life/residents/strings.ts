/** 居民 DOM 的介面字（台詞與名稱在 ../catalog.ts） */
import type { Localized } from '../types'

export const STRINGS = {
  /** 打招呼鈕上的字 */
  greet: { zh: '打招呼', en: 'Wave' } satisfies Localized,
  /** aria-label：「跟〈居民名稱〉打招呼」 */
  greetLabel: (name: string): Localized => ({ zh: `跟${name}打招呼`, en: `Wave to the ${name}` }),
} as const
