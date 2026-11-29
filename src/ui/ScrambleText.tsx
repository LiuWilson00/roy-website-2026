/**
 * ScrambleText：亂碼解成字（HUD 小標、讀數）。真正的文字放在 sr-only，動畫那層 aria-hidden。
 */
import { useRef } from 'react'
import { gsap, SCRAMBLE_CHARS, useGSAP } from '../engine/gsap'
import { motion } from '../engine/motion'
import { useReducedMotion } from '../engine/tier'

export interface ScrambleTextProps {
  as?: 'span' | 'div' | 'p'
  text: string
  className?: string
  /** false＝先佔位不顯示；轉 true 播放 */
  play?: boolean
  duration?: number
}

export function ScrambleText({
  as: Tag = 'span',
  text,
  className,
  play = true,
  duration = motion.dur.base,
}: ScrambleTextProps) {
  const fx = useRef<HTMLSpanElement | null>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const el = fx.current
      if (!el) return
      // 這層的文字不經過 React（外掛會直接改 DOM），所以全部在這裡寫
      if (!play) {
        el.textContent = text
        el.style.visibility = 'hidden'
        return
      }
      el.style.visibility = ''
      el.textContent = ''
      gsap.to(el, { duration, scrambleText: { text, chars: SCRAMBLE_CHARS, speed: 0.6 } })
    },
    { dependencies: [text, play, duration, reduced], revertOnUpdate: true },
  )

  if (reduced) return <Tag className={className}>{text}</Tag>

  return (
    <Tag className={className}>
      <span className="ui-sr-only">{text}</span>
      <span ref={fx} aria-hidden="true" />
    </Tag>
  )
}
