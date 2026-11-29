/**
 * 動態語言常數（DESIGN.md §5）。區域與小模組的時長、easing、stagger 一律從這裡拿，不寫死數字。
 */
export const motion = {
  dur: {
    /** hover、按下、tooltip、游標 */
    micro: 0.18,
    /** 小元件進出、標籤、切換狀態 */
    fast: 0.4,
    /** 面板、標題、卡片的進場（預設） */
    base: 0.8,
    /** 一區的主視覺、case study 展開 */
    slow: 1.4,
  },
  ease: {
    /** 所有進場 */
    enter: 'expo.out',
    /** 所有退場 */
    exit: 'power2.in',
    /** 位置對位置的移動、面板切換、跳站 */
    move: 'power3.inOut',
    /** 只給可以摸的東西 */
    spring: 'elastic.out(1, 0.6)',
    springSoft: 'back.out(1.6)',
  },
  stagger: {
    /** 標題逐字；整行總延遲上限 charsMax */
    chars: 0.025,
    charsMax: 0.5,
    /** 內文逐行 */
    lines: 0.06,
    /** 列表／卡片／標籤；最多 itemsMax 項有延遲 */
    items: 0.06,
    itemsMax: 8,
    /** 2D 排列 */
    grid: 0.03,
    /** HUD 框線每段 */
    frame: 0.08,
  },
  /** 進場三拍：每拍跟上一拍重疊的比例 */
  beatOverlap: 0.4,
  /** 退場位移（px） */
  exitShift: 24,
  /** 相機跟捲動的平滑（秒，越大越滑）；low 直接跟 */
  scrub: { high: 0.6, mid: 0.4, low: 0, static: 0 },
  /** 軟吸附（§5.4） */
  snap: { idleMs: 150, rangeVh: 18, durMin: 0.4, durMax: 0.8 },
  /** 跳站時長（秒），依距離 */
  jump: { durMin: 1.2, durMax: 2.4 },
} as const

export type Motion = typeof motion

/** 標題逐字的間隔：字多就縮小，整行不超過 charsMax */
export const charStagger = (count: number): number =>
  count <= 1 ? 0 : Math.min(motion.stagger.chars, motion.stagger.charsMax / count)

/** 列表 stagger：超過 itemsMax 的一起出 */
export const itemStagger = (index: number): number =>
  Math.min(index, motion.stagger.itemsMax) * motion.stagger.items
