/**
 * 「藍圖線稿」插圖的積木（DESIGN.md §8.4）。擁有者：MW-6。
 * - viewBox 1600×1000、只有線；主線＝專案強調色、次線＝dim、標註＝amber、重點一處＝magenta
 * - 元素依出場順序包在 <Step n={1…5}>：1 格線外框、2 主體輪廓、3 細節、4 標註文字、5 資料流／脈動
 * - 進場：捲進視窗時依 step 用 DrawSVG 描出；資料流（.bp-flow）與脈動（.bp-pulse）是 CSS 循環
 * - 文字是 <text>，由元件依語言帶入
 */
/* eslint-disable react-refresh/only-export-components -- 工具箱：元件與 hook 放一起 */
import { useId, useRef, type ReactNode, type RefObject, type SVGProps } from 'react'
import type { Lang, Localized } from '../content'
import { gsap, useGSAP } from '../engine/gsap'
import { motion } from '../engine/motion'
import { useReducedMotion } from '../engine/tier'
import './illustrations.css'

export interface IllustrationProps {
  /** 專案強調色（#RRGGBB） */
  accent: string
  lang: Lang
  /** 螢幕閱讀器念的說明 */
  label: string
  className?: string
}

export const VIEW_W = 1600
export const VIEW_H = 1000

const SHAPES = 'path, line, circle, rect, ellipse, polyline, polygon'

/** 捲進視窗時依 data-step 描出。reduced-motion／static：直接是最終狀態 */
export function useBlueprint(ref: RefObject<SVGSVGElement | null>, deps: readonly unknown[] = [], replayOnHover = false) {
  const reduced = useReducedMotion()
  useGSAP(
    () => {
      const svg = ref.current
      if (!svg || reduced) return
      const groups = Array.from(svg.querySelectorAll<SVGGElement>('[data-step]')).sort(
        (a, b) => Number(a.dataset.step) - Number(b.dataset.step),
      )
      const tl = gsap.timeline({ paused: true, defaults: { ease: motion.ease.enter } })
      let lastStep = -1
      let at = -motion.dur.fast
      for (const g of groups) {
        const step = Number(g.dataset.step)
        if (step !== lastStep) {
          at += motion.dur.fast
          lastStep = step
        }
        const all = Array.from(g.querySelectorAll<SVGElement>(SHAPES))
        const lines = all.filter((el) => !el.closest('.bp-flow, .bp-fill, .bp-hatch, .bp-solid'))
        const rest = [
          ...Array.from(g.querySelectorAll<SVGElement>('text')),
          ...all.filter((el) => el.closest('.bp-flow, .bp-fill, .bp-hatch, .bp-solid')),
        ]
        if (lines.length) {
          tl.fromTo(lines, { drawSVG: '0%' }, { drawSVG: '100%', duration: motion.dur.slow, stagger: { amount: motion.dur.base } }, at)
        }
        if (rest.length) {
          tl.fromTo(rest, { autoAlpha: 0 }, { autoAlpha: 1, duration: motion.dur.base, stagger: { amount: motion.dur.fast } }, at + motion.dur.fast)
        }
      }
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return
          tl.play()
          io.disconnect()
        },
        { threshold: 0.25 },
      )
      io.observe(svg)
      // 小行星帶的小插圖：滑鼠移上去再描一次（描完才會重播，不打斷進場）
      const replay = () => {
        if (tl.progress() === 1) tl.restart()
      }
      if (replayOnHover) svg.addEventListener('pointerenter', replay)
      return () => {
        io.disconnect()
        svg.removeEventListener('pointerenter', replay)
      }
    },
    { dependencies: [reduced, replayOnHover, ...deps], revertOnUpdate: true },
  )
}

interface BlueprintProps extends IllustrationProps {
  children: ReactNode
  /** 預設 1600×1000；小圖示可以改 */
  width?: number
  height?: number
  /** 畫 40px 格線底（預設 true） */
  grid?: boolean
  /** 滑鼠移上去重播描線（預設 false） */
  replayOnHover?: boolean
}

/** 插圖的外框：<svg>＋格線＋進場動畫 */
export function Blueprint({ accent, lang, label, className, children, width = VIEW_W, height = VIEW_H, grid = true, replayOnHover = false }: BlueprintProps) {
  const ref = useRef<SVGSVGElement | null>(null)
  const id = useId().replace(/:/g, '')
  useBlueprint(ref, [lang], replayOnHover)
  return (
    <svg
      ref={ref}
      className={className ? `bp ${className}` : 'bp'}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      style={{ ['--bp-accent' as string]: accent }}
    >
      <defs>
        <pattern id={`${id}-grid`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" className="bp-gridline" />
        </pattern>
        <pattern id={`${id}-hatch`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="12" className="bp-hatchline" />
        </pattern>
      </defs>
      {grid && (
        <g data-step="1">
          <rect className="bp-solid" x="0" y="0" width={width} height={height} fill={`url(#${id}-grid)`} stroke="none" />
          <path className="bp-sub" d={`M20 60V20H60 M${width - 60} 20H${width - 20}V60 M${width - 20} ${height - 60}V${height - 20}H${width - 60} M60 ${height - 20}H20V${height - 60}`} />
        </g>
      )}
      {children}
    </svg>
  )
}

export function Step({ n, children, ...rest }: { n: 1 | 2 | 3 | 4 | 5; children: ReactNode } & SVGProps<SVGGElement>) {
  return (
    <g data-step={n} {...rest}>
      {children}
    </g>
  )
}

type Tone = 'main' | 'sub' | 'dim' | 'hot' | 'grey'
const toneClass = (tone: Tone) => `bp-${tone}`

// ───────────────────────── 等角 30° ─────────────────────────

const C = Math.cos(Math.PI / 6)
const S = 0.5

/** 等角座標 → 畫面座標。原點 (ox, oy)；a 往右上、b 往左上、z 往上 */
export const iso = (ox: number, oy: number, a: number, b: number, z = 0): [number, number] => [
  ox + (a - b) * C,
  oy - (a + b) * S - z,
]

const pts = (list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

export interface IsoBoxProps {
  /** 前下角的畫面座標 */
  x: number
  y: number
  /** 往右上的邊長、往左上的邊長、高 */
  w: number
  d: number
  h: number
  tone?: Tone
  /** 頂面淡填 */
  fill?: boolean
  label?: string
  sub?: string
  /** 標籤放哪：預設在方塊下方 */
  labelAt?: 'below' | 'above'
  className?: string
}

/** 等角方塊：系統元件 */
export function IsoBox({ x, y, w, d, h, tone = 'main', fill, label, sub, labelAt = 'below', className }: IsoBoxProps) {
  const p = (a: number, b: number, z: number) => iso(x, y, a, b, z)
  const top = [p(0, 0, h), p(w, 0, h), p(w, d, h), p(0, d, h)]
  const left = [p(0, 0, 0), p(0, 0, h), p(0, d, h), p(0, d, 0)]
  const right = [p(0, 0, 0), p(w, 0, 0), p(w, 0, h), p(0, 0, h)]
  const cx = x + ((w - d) * C) / 2
  const ly = labelAt === 'below' ? y + 34 : y - (w + d) * S - h - 18
  return (
    <g className={className}>
      {fill && <polygon className="bp-fill" points={pts(top)} />}
      <polygon className={toneClass(tone)} points={pts(top)} />
      <polygon className={toneClass(tone)} points={pts(left)} />
      <polygon className={toneClass(tone)} points={pts(right)} />
      {label && (
        <text className={`bp-label bp-label--${tone === 'grey' ? 'grey' : 'strong'}`} x={cx} y={ly} textAnchor="middle">
          {label}
        </text>
      )}
      {sub && (
        <text className="bp-label bp-label--small" x={cx} y={ly + 28} textAnchor="middle">
          {sub}
        </text>
      )}
    </g>
  )
}

// ───────────────────────── 標註 ─────────────────────────

/** 尺寸標註線：兩端短豎線＋等寬數字（amber） */
export function Dim({ x1, y1, x2, y2, label, offset = -14 }: { x1: number; y1: number; x2: number; y2: number; label: string; offset?: number }) {
  const horizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1)
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  return (
    <g>
      <line className="bp-dim" x1={x1} y1={y1} x2={x2} y2={y2} />
      {horizontal ? (
        <>
          <line className="bp-dim" x1={x1} y1={y1 - 10} x2={x1} y2={y1 + 10} />
          <line className="bp-dim" x1={x2} y1={y2 - 10} x2={x2} y2={y2 + 10} />
          <text className="bp-label bp-label--dim" x={mx} y={my + offset} textAnchor="middle">
            {label}
          </text>
        </>
      ) : (
        <>
          <line className="bp-dim" x1={x1 - 10} y1={y1} x2={x1 + 10} y2={y1} />
          <line className="bp-dim" x1={x2 - 10} y1={y2} x2={x2 + 10} y2={y2} />
          <text className="bp-label bp-label--dim" x={mx + offset} y={my + 8} textAnchor={offset < 0 ? 'end' : 'start'}>
            {label}
          </text>
        </>
      )}
    </g>
  )
}

/** 引線標籤：從 (x, y) 拉一條折線到文字 */
export function Leader({ x, y, tx, ty, label, tone = 'sub', anchor }: { x: number; y: number; tx: number; ty: number; label: string; tone?: Tone; anchor?: 'start' | 'end' }) {
  const a = anchor ?? (tx >= x ? 'start' : 'end')
  const run = a === 'start' ? 36 : -36
  return (
    <g>
      <circle className={toneClass(tone)} cx={x} cy={y} r="5" />
      <polyline className={toneClass(tone)} points={`${x},${y} ${tx},${ty} ${tx + run},${ty}`} />
      <text className={`bp-label${tone === 'hot' ? ' bp-label--hot' : ''}`} x={tx + run + (a === 'start' ? 10 : -10)} y={ty + 8} textAnchor={a}>
        {label}
      </text>
    </g>
  )
}

/** 資料流：虛線沿路徑循環流動 */
export function Flow({ d, tone = 'main', reverse }: { d: string; tone?: Tone; reverse?: boolean }) {
  return (
    <g className={`bp-flow${reverse ? ' bp-flow--reverse' : ''}`}>
      <path className={toneClass(tone)} d={d} />
    </g>
  )
}

/** 節點：小圓＋可選的脈動 */
export function Node({ x, y, r = 8, tone = 'main', pulse }: { x: number; y: number; r?: number; tone?: Tone; pulse?: boolean }) {
  return (
    <g>
      {pulse && (
        <g className="bp-solid">
          <circle className={`bp-pulse ${toneClass(tone)}`} cx={x} cy={y} r={r * 2.4} />
        </g>
      )}
      <circle className={toneClass(tone)} cx={x} cy={y} r={r} />
    </g>
  )
}

export function Label({ x, y, children, anchor = 'start', kind }: { x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end'; kind?: 'strong' | 'small' | 'dim' | 'hot' | 'grey' }) {
  return (
    <text className={kind ? `bp-label bp-label--${kind}` : 'bp-label'} x={x} y={y} textAnchor={anchor}>
      {children}
    </text>
  )
}

/** 切角矩形的 path */
export const chamfer = (x: number, y: number, w: number, h: number, c = 14): string =>
  `M${x + c} ${y}H${x + w}V${y + h - c}L${x + w - c} ${y + h}H${x}V${y + c}Z`

/** 圓角矩形的 path（裝置、卡片） */
export const rounded = (x: number, y: number, w: number, h: number, r = 16): string =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`

/** 雲朵輪廓（中心 cx, cy；寬 w） */
export const cloud = (cx: number, cy: number, w: number): string => {
  const u = w / 10
  return `M${cx - 4 * u} ${cy + 2 * u}a${1.8 * u} ${1.8 * u} 0 0 1 ${0.4 * u} ${-3.5 * u}a${2.6 * u} ${2.6 * u} 0 0 1 ${4.8 * u} ${-1.2 * u}a${2 * u} ${2 * u} 0 0 1 ${3.4 * u} ${1.6 * u}a${1.6 * u} ${1.6 * u} 0 0 1 ${-0.6 * u} ${3.1 * u}Z`
}

export const pickText = (l: Localized, lang: Lang): string => l[lang]
