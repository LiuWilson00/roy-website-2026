/**
 * MagneticButton：游標靠近被吸、離開彈回的切角按鈕。有 href 就是 <a>，否則 <button>。
 */
import { useRef } from 'react'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { gsap, useGSAP } from '../engine/gsap'
import { motion } from '../engine/motion'
import { isTouch, useReducedMotion } from '../engine/tier'

interface MagneticBase {
  children: ReactNode
  className?: string
  variant?: 'primary' | 'ghost'
  /** 位移佔游標偏移的比例 */
  strength?: number
}
type AsAnchor = MagneticBase & { href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof MagneticBase | 'href'>
type AsButton = MagneticBase & { href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof MagneticBase>
export type MagneticButtonProps = AsAnchor | AsButton

type QuickTo = ReturnType<typeof gsap.quickTo>

export function MagneticButton({ children, className, variant = 'primary', strength = 0.35, ...rest }: MagneticButtonProps) {
  const ref = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()
  const setRef = (node: HTMLElement | null) => {
    ref.current = node
  }

  useGSAP(
    () => {
      const el = ref.current
      if (!el || reduced || isTouch()) return
      let xTo: QuickTo | null = null
      let yTo: QuickTo | null = null
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return
        const opts = { duration: motion.dur.micro, ease: motion.ease.enter }
        xTo ??= gsap.quickTo(el, 'x', opts)
        yTo ??= gsap.quickTo(el, 'y', opts)
        // 扣掉目前的位移，量的是原位的中心
        const r = el.getBoundingClientRect()
        const cx = r.left + r.width / 2 - Number(gsap.getProperty(el, 'x'))
        const cy = r.top + r.height / 2 - Number(gsap.getProperty(el, 'y'))
        xTo((e.clientX - cx) * strength)
        yTo((e.clientY - cy) * strength)
      }
      const onLeave = () => {
        xTo = yTo = null
        gsap.to(el, { x: 0, y: 0, duration: motion.dur.base, ease: motion.ease.spring, overwrite: true })
      }
      el.addEventListener('pointermove', onMove)
      el.addEventListener('pointerleave', onLeave)
      return () => {
        el.removeEventListener('pointermove', onMove)
        el.removeEventListener('pointerleave', onLeave)
      }
    },
    { dependencies: [reduced, strength], revertOnUpdate: true },
  )

  const cls = `ui-magnetic ui-magnetic--${variant}${className ? ` ${className}` : ''}`
  const label = <span className="ui-magnetic__label">{children}</span>

  if (rest.href !== undefined) {
    return (
      <a ref={setRef} {...rest} className={cls}>
        {label}
      </a>
    )
  }
  return (
    <button ref={setRef} type="button" {...rest} className={cls}>
      {label}
    </button>
  )
}
