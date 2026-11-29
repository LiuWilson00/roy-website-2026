/** 居民 DOM 的介面字（台詞與名稱在 ../catalog.ts） */
import type { Localized } from '../types'

export const STRINGS = {
  /** 打招呼鈕上的字 */
  greet: { zh: '打招呼', en: 'Wave' } satisfies Localized,
  /**
   * 接在按鈕上的字後面、只給螢幕閱讀器的那一段：「G 打招呼：〈居民名稱〉」／「G Wave to the 〈name〉」。
   * 不用 aria-label 蓋掉：無障礙名稱要包含看得到的字（WCAG 2.5.3；Lighthouse 的 label-content-name-mismatch，MW-24）
   */
  greetTo: (name: string): Localized => ({ zh: `：${name}`, en: ` to the ${name}` }),
} as const
