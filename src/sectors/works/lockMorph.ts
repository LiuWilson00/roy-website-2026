/**
 * 鎖定環的形狀互換（MW-14，DESIGN.md §5.6：形狀互換用 MorphSVG）。
 * 自己一個 lazy chunk：MorphSVGPlugin 不進首屏，也不進其餘區域的 chunk（index.tsx 用 import() 載）。
 *   seek（菱形，搜尋中）→ circle（鎖定）：到站時播一次
 *   circle ↔ frame（八角鎖定框）：hover／focus
 */
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { gsap, motion } from '../../engine'

gsap.registerPlugin(MorphSVGPlugin)

export const LOCK_SHAPES = {
  circle: 'M50 2A48 48 0 0 1 98 50A48 48 0 0 1 50 98A48 48 0 0 1 2 50A48 48 0 0 1 50 2Z',
  frame: 'M30 2H70L98 30V70L70 98H30L2 70V30Z',
  seek: 'M50 2L98 50L50 98L2 50Z',
} as const

export type LockShape = keyof typeof LOCK_SHAPES

export function morphLock(path: SVGPathElement, to: LockShape, from?: LockShape) {
  if (from) gsap.set(path, { morphSVG: LOCK_SHAPES[from] })
  return gsap.to(path, {
    morphSVG: { shape: LOCK_SHAPES[to], shapeIndex: 0 },
    duration: from ? motion.dur.slow : motion.dur.fast,
    ease: motion.ease.enter,
    overwrite: 'auto',
  })
}
