/**
 * 小行星帶專屬插圖的小積木（MW-15）。畫布 320×200，沿用 kit 的藍圖線稿語彙。
 * 每張插圖是一個 Art 元件（只回傳 <Step> 群組），外框由 belt/index.tsx 的 BeltIllustration 包。
 */
/* eslint-disable react-refresh/only-export-components -- 工具箱：元件與純函式放一起 */
import type { ReactNode } from 'react'
import type { Lang } from '../../content'

export type Art = (props: { lang: Lang }) => ReactNode

/** 依語言挑字 */
export const tr = (lang: Lang, zh: string, en: string): string => (lang === 'zh' ? zh : en)

/** 等角小方塊（中心 cx, cy；邊長 s）：六角外框＋三條內稜 */
export const cube = (cx: number, cy: number, s: number): string => {
  const w = +(s * 0.866).toFixed(1)
  const h = s / 2
  return `M${cx} ${cy - s}l${w} ${h}v${s}l${-w} ${h}l${-w} ${-h}v${-s}zM${cx} ${cy}v${s}M${cx} ${cy}l${w} ${-h}M${cx} ${cy}l${-w} ${-h}`
}

/** 等角平面（菱形；中心 cx, cy；半寬 w） */
export const plane = (cx: number, cy: number, w: number): string => `M${cx} ${cy - w / 2}l${w} ${w / 2}l${-w} ${w / 2}l${-w} ${-w / 2}z`

/** 打勾（中心 x, y） */
export const check = (x: number, y: number, s = 4): string => `M${x - s} ${y}l${s * 0.7} ${s * 0.8}l${s * 1.3} ${-s * 1.6}`

/** 一疊等長或不等長的橫線：rows = [dy, 長度] */
export const lines = (x: number, y: number, rows: [number, number][]): string => rows.map(([dy, len]) => `M${x} ${y + dy}h${len}`).join('')

/** 手寫感的波浪線 */
export const scribble = (x: number, y: number, n: number, step = 10): string => `M${x} ${y}q${step / 2} ${-step / 2} ${step} 0${`t${step} 0`.repeat(Math.max(0, n - 1))}`

/** 山形圖片佔位（框的左下角 x, y；寬 w、高 h） */
export const mountain = (x: number, y: number, w: number, h: number): string =>
  `M${x} ${y}l${w * 0.3} ${-h * 0.7}l${w * 0.22} ${h * 0.4}l${w * 0.16} ${-h * 0.25}l${w * 0.32} ${h * 0.55}`

/** 小尺寸標註：水平線＋兩端短豎線＋文字（amber） */
export function MiniDim({ x1, x2, y, label, below }: { x1: number; x2: number; y: number; label: string; below?: boolean }) {
  return (
    <g>
      <path className="bp-dim" d={`M${x1} ${y}H${x2}M${x1} ${y - 4}v8M${x2} ${y - 4}v8`} />
      <text className="bp-label bp-label--dim bp-label--small" x={(x1 + x2) / 2} y={below ? y + 11 : y - 5} textAnchor="middle">
        {label}
      </text>
    </g>
  )
}

/** 虛線（靜態，版型切線、導引框） */
export function Dash({ d, tone = 'sub' }: { d: string; tone?: 'main' | 'sub' | 'grey' | 'dim' | 'hot' }) {
  return <path className={`bp-${tone}`} d={d} strokeDasharray="3 4" />
}
