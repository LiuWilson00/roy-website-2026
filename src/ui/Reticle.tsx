/**
 * Reticle：準星游標。移到可互動物件上收成鎖定框（四個角括號，套在該物件的外框）。
 * 文字輸入保留系統游標（html.has-reticle 的規則在 ui.css）。
 */
import { useRef } from 'react'
import { gsap, useGSAP } from '../engine/gsap'
import { motion } from '../engine/motion'
import { isTouch, useReducedMotion } from '../engine/tier'

const LOCKABLE = 'a, button, [role="button"], [data-reticle]'
const NATIVE_CURSOR = 'input, textarea, select, [contenteditable]'
/** 鎖定框比物件外擴（px） */
const PAD = 6

export function Reticle() {
  const root = useRef<HTMLDivElement | null>(null)
  const aim = useRef<HTMLDivElement | null>(null)
  const lock = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()
  const off = reduced || isTouch()

  useGSAP(
    () => {
      const el = root.current
      const dot = aim.current
      const box = lock.current
      if (!el || !dot || !box || off) return
      const html = document.documentElement
      html.classList.add('has-reticle')
      const opts = { duration: motion.dur.micro, ease: motion.ease.enter }
      const xTo = gsap.quickTo(dot, 'x', opts)
      const yTo = gsap.quickTo(dot, 'y', opts)
      const fade = (node: Element, opacity: number) => gsap.to(node, { opacity, ...opts, overwrite: 'auto' })
      let shown = false
      let target: Element | null = null

      // 尺寸直接設（不補間 width／height），只有 opacity 與 scale 在動
      const place = () => {
        if (!target) return
        if (!target.isConnected) return setTarget(null)
        const r = target.getBoundingClientRect()
        gsap.set(box, { x: r.left - PAD, y: r.top - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 })
      }
      const setTarget = (next: Element | null) => {
        if (next === target) return
        target = next
        el.classList.toggle('is-locked', !!next)
        if (next) {
          place()
          gsap.fromTo(box, { opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1, ...opts, overwrite: 'auto' })
        } else fade(box, 0)
      }
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return
        const over = e.target instanceof Element ? e.target : null
        // 文字輸入上讓位給系統游標
        const native = !!over?.closest(NATIVE_CURSOR)
        if (native === shown) {
          shown = !native
          fade(el, shown ? 1 : 0)
          if (shown) {
            xTo(e.clientX, e.clientX)
            yTo(e.clientY, e.clientY)
          }
        }
        xTo(e.clientX)
        yTo(e.clientY)
        setTarget(native ? null : (over?.closest(LOCKABLE) ?? null))
        place()
      }
      const onLeave = () => {
        shown = false
        fade(el, 0)
        setTarget(null)
      }
      window.addEventListener('pointermove', onMove, { passive: true })
      window.addEventListener('scroll', place, { passive: true, capture: true })
      html.addEventListener('pointerleave', onLeave)
      return () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('scroll', place, { capture: true })
        html.removeEventListener('pointerleave', onLeave)
        html.classList.remove('has-reticle')
      }
    },
    { dependencies: [off], revertOnUpdate: true },
  )

  if (off) return null

  return (
    <div ref={root} className="ui-reticle" aria-hidden="true">
      <div ref={aim} className="ui-reticle__aim">
        <span className="ui-reticle__ring" />
        <span className="ui-reticle__dot" />
      </div>
      <div ref={lock} className="ui-reticle__lock">
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  )
}
