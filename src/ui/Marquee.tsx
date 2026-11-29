/**
 * Marquee：無限橫向捲動。清單畫兩份（第二份 aria-hidden），軌道走 -50% 後無縫接回。
 */
import { useRef } from 'react'
import { gsap, useGSAP } from '../engine/gsap'
import { useReducedMotion } from '../engine/tier'

export interface MarqueeProps {
  items: string[]
  className?: string
  /** px／秒 */
  speed?: number
  separator?: string
}

export function Marquee({ items, className, speed = 40, separator = '·' }: MarqueeProps) {
  const track = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()
  // 陣列每次 render 都是新的，用內容當依賴
  const key = items.join('\u0000')

  useGSAP(
    () => {
      const el = track.current
      if (!el || reduced || speed <= 0) return
      const loop = el.scrollWidth / 2
      if (loop <= 0) return
      // 等速的連續迴圈：這裡允許 linear（§5.2 的例外）
      const tween = gsap.to(el, { xPercent: -50, duration: loop / speed, ease: 'none', repeat: -1 })
      const onVisibility = () => tween.paused(document.hidden)
      onVisibility()
      document.addEventListener('visibilitychange', onVisibility)
      return () => document.removeEventListener('visibilitychange', onVisibility)
    },
    { dependencies: [key, speed, separator, reduced], revertOnUpdate: true },
  )

  const group = (hidden: boolean) => (
    <ul className="ui-marquee__group" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <li key={`${item}-${i}`} className="ui-marquee__item">
          {item}
          <span className="ui-marquee__sep" aria-hidden="true">
            {separator}
          </span>
        </li>
      ))}
    </ul>
  )
  const cls = `ui-marquee${reduced ? ' ui-marquee--static' : ''}${className ? ` ${className}` : ''}`

  return (
    <div className={cls}>
      <div ref={track} className="ui-marquee__track">
        {group(false)}
        {!reduced && group(true)}
      </div>
    </div>
  )
}
