/**
 * CountUp：數字從 0 滾到定值。每一幀直接寫 textContent，不經過 React state。
 */
import { useRef } from 'react'
import { gsap, useGSAP } from '../engine/gsap'
import { motion } from '../engine/motion'
import { useReducedMotion } from '../engine/tier'

export interface CountUpProps {
  value: number
  prefix?: string
  suffix?: string
  decimals?: number
  className?: string
  /** 每次 false → true 播一次 */
  play?: boolean
  duration?: number
}

export function CountUp({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  className,
  play = true,
  duration = motion.dur.slow,
}: CountUpProps) {
  const fx = useRef<HTMLSpanElement | null>(null)
  const reduced = useReducedMotion()
  const format = (n: number) => `${prefix}${n.toFixed(decimals)}${suffix}`

  useGSAP(
    () => {
      const el = fx.current
      if (!el) return
      const write = (n: number) => {
        el.textContent = `${prefix}${n.toFixed(decimals)}${suffix}`
      }
      if (reduced) return write(value)
      write(0)
      if (!play) return
      const proxy = { n: 0 }
      gsap.to(proxy, { n: value, duration, ease: motion.ease.enter, onUpdate: () => write(proxy.n) })
    },
    { dependencies: [value, prefix, suffix, decimals, play, duration, reduced], revertOnUpdate: true },
  )

  return (
    <span className={className ? `ui-countup ${className}` : 'ui-countup'}>
      {/* 讀屏只念最終值；滾動那層是裝飾 */}
      <span className="ui-sr-only">{format(value)}</span>
      <span ref={fx} aria-hidden="true" />
    </span>
  )
}
