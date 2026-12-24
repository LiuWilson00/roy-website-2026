/**
 * GlassPanel：玻璃底＋切角＋游標位置的邊框光暈（Spotlight）。內容卡片的基本容器。
 * `frame` 會加上 HudFrame 框線；`label` 是頂部那行等寬小標（裝飾，aria-hidden）。
 */
import { useRef, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react'
import { HudFrame } from './HudFrame'
import { useMoreHint } from './useMoreHint'

export interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  /** 加 HUD 框線（預設 true） */
  frame?: boolean
  /** 頂部小標，例 '// SECTOR 04 · WORKS' */
  label?: string
  /** 邊上的小編號 */
  code?: string
  size?: 'md' | 'sm'
}

export function GlassPanel({ children, frame = true, label, code, size = 'md', className, ...rest }: GlassPanelProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - r.left}px`)
    el.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  const body = useRef<HTMLDivElement | null>(null)
  useMoreHint(body)
  return (
    <div
      ref={ref}
      className={['glass', size === 'sm' ? 'glass--sm' : '', 'js-frame', className].filter(Boolean).join(' ')}
      onPointerMove={onMove}
      {...rest}
    >
      <div className="glass__bg" aria-hidden="true" />
      {frame && <HudFrame cut={size === 'sm' ? 8 : 14} code={code} />}
      {label && (
        <div className="glass__label js-kicker" aria-hidden="true">
          {label}
        </div>
      )}
      <div ref={body} className="glass__body">{children}</div>
    </div>
  )
}
