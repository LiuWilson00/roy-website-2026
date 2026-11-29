/**
 * SplitReveal：大標逐字從行遮罩下方滑入（DESIGN.md §5.5 第二拍）。中英文都拆到字。
 */
import { createElement, useRef } from 'react'
import { gsap, SplitText, useGSAP } from '../engine/gsap'
import { charStagger, motion } from '../engine/motion'
import { useReducedMotion } from '../engine/tier'

export interface SplitRevealProps {
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
  children: string
  className?: string
  /** false＝藏在遮罩下等待；轉 true 播放，轉回 false 重設 */
  play?: boolean
  delay?: number
}

export function SplitReveal({ as = 'h2', children, className, play = true, delay = 0 }: SplitRevealProps) {
  const ref = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const el = ref.current
      // reduced：不拆字，直接顯示最終狀態
      if (!el || reduced) return
      const split = SplitText.create(el, {
        type: 'chars,lines',
        mask: 'lines',
        aria: 'auto',
        // 字體載入／寬度改變會重拆；回傳的 tween 由 SplitText 接續進度
        autoSplit: true,
        onSplit: (self) => {
          gsap.set(self.chars, { yPercent: 110 })
          if (!play) return
          return gsap.to(self.chars, {
            yPercent: 0,
            duration: motion.dur.base,
            ease: motion.ease.enter,
            stagger: charStagger(self.chars.length),
            delay,
          })
        },
      })
      return () => split.revert()
    },
    { dependencies: [children, play, delay, reduced], revertOnUpdate: true },
  )

  // key＝文字：換語言時整個元素重掛，避免 React 更新到被 SplitText 換掉的節點
  return createElement(as, { key: children, ref, className: className ? `ui-split ${className}` : 'ui-split' }, children)
}
