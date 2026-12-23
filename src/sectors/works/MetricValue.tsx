/**
 * MetricValue：數字 count-up，保留千分位與前後綴（'6,491'、'3,100+'）。
 * src/ui 的 CountUp 不做千分位，這裡包一層（交接有寫，MW-8 可收斂回 src/ui）。
 */
import { useRef } from 'react'
import type { Metric } from '../../content'
import { gsap, motion, useGSAP, useReducedMotion } from '../../engine'
import { splitMetric } from './format'

export function MetricValue({ metric, play = true, className }: { metric: Metric; play?: boolean; className?: string }) {
  const fx = useRef<HTMLSpanElement | null>(null)
  const rule = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()
  const parts = splitMetric(metric)

  useGSAP(
    () => {
      const el = fx.current
      if (!el || !parts) return
      const write = (n: number) => {
        const fixed = n.toFixed(parts.decimals)
        el.textContent = `${parts.prefix}${parts.grouped ? Number(fixed).toLocaleString('en-US', { minimumFractionDigits: parts.decimals }) : fixed}${parts.suffix}`
      }
      if (reduced) return write(parts.value)
      write(0)
      gsap.set(rule.current, { scaleX: 0 })
      if (!play) return
      const proxy = { n: 0 }
      // expo.out 到 dur.base 時數字已經看不出在跳，這時展開底下的細線
      gsap.to(rule.current, { scaleX: 1, duration: motion.dur.base, delay: motion.dur.base, ease: motion.ease.enter })
      gsap.to(proxy, { n: parts.value, duration: motion.dur.slow, ease: motion.ease.enter, onUpdate: () => write(proxy.n) })
    },
    { dependencies: [metric.value, play, reduced], revertOnUpdate: true },
  )

  if (!parts)
    return (
      <span className={className}>
        {metric.value}
        <i className="ui-rule" aria-hidden="true" />
      </span>
    )
  return (
    <span className={className}>
      <span className="ui-sr-only">{metric.value}</span>
      <span ref={fx} aria-hidden="true">
        {metric.value}
      </span>
      <i ref={rule} className="ui-rule" aria-hidden="true" />
    </span>
  )
}
