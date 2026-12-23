/**
 * 分頁底線：容器裡放一個 `<i className="ui-tabline">`，它會滑到 `aria-pressed="true"` 的按鈕底下（MW-31）。
 * 只動 transform；第一次、改尺寸、減少動態時直接到位。
 */
import { useEffect, useRef, type RefObject } from 'react'
import { gsap } from '../engine/gsap'
import { motion } from '../engine/motion'
import { isReduced } from '../engine/tier'

export function useSlidingLine(host: RefObject<HTMLElement | null>, active: number, deps: readonly unknown[] = []): void {
  const placed = useRef(false)
  useEffect(() => {
    const el = host.current
    const line = el?.querySelector<HTMLElement>('.ui-tabline')
    if (!el || !line) return
    const move = (animate: boolean) => {
      const tab = el.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (!tab || !tab.offsetWidth) return
      const to = { x: tab.offsetLeft, y: tab.offsetTop + tab.offsetHeight - el.clientHeight, scaleX: tab.offsetWidth, overwrite: true }
      if (animate && !isReduced()) gsap.to(line, { ...to, duration: motion.dur.fast, ease: motion.ease.move })
      else gsap.set(line, to)
      placed.current = true
    }
    move(placed.current)
    let first = true
    const ro = new ResizeObserver(() => {
      // observe 當下會先呼叫一次，那次不是改尺寸
      if (!first) move(false)
      first = false
    })
    ro.observe(el)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, active, ...deps])
  useEffect(() => {
    const line = host.current?.querySelector('.ui-tabline')
    return () => {
      if (line) gsap.killTweensOf(line)
    }
  }, [host])
}
