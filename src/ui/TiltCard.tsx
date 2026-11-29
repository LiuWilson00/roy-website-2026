/**
 * TiltCard：跟游標 3D 傾斜＋反光（--mx／--my 給 CSS 的 radial-gradient）。離開彈回。
 */
import { useRef } from 'react'
import type { ReactNode } from 'react'
import { gsap, useGSAP } from '../engine/gsap'
import { motion } from '../engine/motion'
import { isTouch, useReducedMotion } from '../engine/tier'

export interface TiltCardProps {
  children: ReactNode
  className?: string
  /** 最大傾斜角（度） */
  max?: number
}

type QuickTo = ReturnType<typeof gsap.quickTo>

export function TiltCard({ children, className, max = 8 }: TiltCardProps) {
  const wrap = useRef<HTMLDivElement | null>(null)
  const inner = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const el = wrap.current
      const card = inner.current
      if (!el || !card || reduced || isTouch()) return
      let rx: QuickTo | null = null
      let ry: QuickTo | null = null
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return
        const opts = { duration: motion.dur.micro, ease: motion.ease.enter }
        rx ??= gsap.quickTo(card, 'rotationX', opts)
        ry ??= gsap.quickTo(card, 'rotationY', opts)
        // 外層不轉，量它的框才穩
        const r = el.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width
        const py = (e.clientY - r.top) / r.height
        rx((0.5 - py) * 2 * max)
        ry((px - 0.5) * 2 * max)
        card.style.setProperty('--mx', `${px * 100}%`)
        card.style.setProperty('--my', `${py * 100}%`)
        el.dataset.active = 'true'
      }
      const onLeave = () => {
        rx = ry = null
        delete el.dataset.active
        gsap.to(card, { rotationX: 0, rotationY: 0, duration: motion.dur.base, ease: motion.ease.spring, overwrite: true })
      }
      el.addEventListener('pointermove', onMove)
      el.addEventListener('pointerleave', onLeave)
      return () => {
        el.removeEventListener('pointermove', onMove)
        el.removeEventListener('pointerleave', onLeave)
        delete el.dataset.active
      }
    },
    { dependencies: [reduced, max], revertOnUpdate: true },
  )

  return (
    <div ref={wrap} className={className ? `ui-tilt ${className}` : 'ui-tilt'}>
      <div ref={inner} className="ui-tilt__inner">
        {children}
        <span className="ui-tilt__glare" aria-hidden="true" />
      </div>
    </div>
  )
}
