/**
 * HudFrame：切角框線＋四角刻度（DESIGN.md §6.4）。放進任何 `position: relative` 的容器，蓋滿它。
 * 線段有 class `hud-line`：useEnterTimeline 的 frame 拍會用 DrawSVG 把它們描出來。
 */
import { useEffect, useRef, useState } from 'react'

export interface HudFrameProps {
  /** 切角大小（px）。面板 14、小元件 8 */
  cut?: number
  /** 邊上的小編號，例 '04-A'（裝飾） */
  code?: string
  className?: string
}

export function HudFrame({ cut = 14, code, className }: HudFrameProps) {
  const ref = useRef<SVGSVGElement | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize((s) => (s.w === Math.round(width) && s.h === Math.round(height) ? s : { w: Math.round(width), h: Math.round(height) }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { w, h } = size
  const i = 0.5 // 讓 1px 的線落在像素上
  const t = 10 // 刻度長
  const outline = `M${cut},${i} H${w - i} V${h - cut} L${w - cut},${h - i} H${i} V${cut} Z`
  return (
    <svg ref={ref} className={className ? `hud-frame ${className}` : 'hud-frame'} aria-hidden="true">
      {w > 0 && (
        <>
          <path className="hud-line hud-frame__outline" d={outline} />
          <path className="hud-line hud-frame__tick" d={`M${w - i - t},${4.5} H${w - 4.5} V${4.5 + t}`} />
          <path className="hud-line hud-frame__tick" d={`M${4.5},${h - 4.5 - t} V${h - 4.5} H${4.5 + t}`} />
          {/* 到站時沿外框跑一次的光（MW-31）：pathLength 固定 100，改尺寸也對得上；平常 opacity 0 */}
          <path className="hud-frame__glint" d={outline} pathLength={100} />
          {code && (
            <text className="hud-frame__code" x={w - 12} y={h - cut - 8} textAnchor="end">
              {code}
            </text>
          )}
        </>
      )}
    </svg>
  )
}
