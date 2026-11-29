/**
 * ClickSpark：按下的位置迸出幾道短線。線是直接 append 的 DOM，播完就移除。
 */
import { useRef } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { gsap, useGSAP } from '../engine/gsap'
import { motion } from '../engine/motion'
import { useReducedMotion } from '../engine/tier'

export interface ClickSparkProps {
  children: ReactNode
  className?: string
  /** 一次幾道 */
  count?: number
}

/** 線飛出去的距離（px） */
const REACH = 28

export function ClickSpark({ children, className, count = 8 }: ClickSparkProps) {
  const layer = useRef<HTMLSpanElement | null>(null)
  const reduced = useReducedMotion()
  // contextSafe：事件裡建的 tween 也會在 unmount 時一起收掉
  const { contextSafe } = useGSAP({ scope: layer })

  const onPointerDown = contextSafe((e: ReactPointerEvent<HTMLSpanElement>) => {
    const host = layer.current
    if (!host || reduced || count <= 0) return
    const r = host.getBoundingClientRect()
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const line = document.createElement('i')
      line.className = 'ui-spark__line'
      line.style.left = `${e.clientX - r.left}px`
      line.style.top = `${e.clientY - r.top}px`
      host.appendChild(line)
      gsap.fromTo(
        line,
        { x: 0, y: 0, rotation: (angle * 180) / Math.PI, opacity: 1 },
        {
          x: Math.cos(angle) * REACH,
          y: Math.sin(angle) * REACH,
          opacity: 0,
          duration: motion.dur.fast,
          ease: motion.ease.enter,
          onComplete: () => line.remove(),
        },
      )
    }
  })

  return (
    <span className={className ? `ui-spark ${className}` : 'ui-spark'} onPointerDown={onPointerDown}>
      {children}
      <span ref={layer} className="ui-spark__layer" aria-hidden="true" />
    </span>
  )
}
