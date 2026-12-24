/**
 * 作品 HUD 的引線（MW-14，DESIGN.md §4.6／ENGINE.md `useBodyAnchor`）：
 * 卡片框線拉一條線連到星球邊緣的錨點，每幀跟著相機更新（直接改 SVG 屬性，不進 React state）。
 * 沒有 3D（static tier）不掛；進場的描線由 PlanetCard 的 timeline 做（`.works-leader__line` 的 stroke-dashoffset）。
 */
import { useEffect, useRef } from 'react'
import type { BodyId } from '../../content'
import { useBodyAnchor, voyage } from '../../engine'
import { leaderPath, type Rect } from './leader'

export function LeaderLine({ bodyId, card = '.works-card' }: { bodyId: BodyId; card?: string }) {
  const svg = useRef<SVGSVGElement | null>(null)
  const line = useRef<SVGPathElement | null>(null)
  const dot = useRef<SVGGElement | null>(null)
  const tap = useRef<SVGRectElement | null>(null)
  const mem = useRef({ rect: null as Rect | null, d: '', shown: false })

  // 只在舞台釘住時畫，這時 SVG 左上角＝螢幕左上角，天體座標直接能用。
  // 卡片跟舞台一起動，相對位置只在尺寸變了才變（語言、視窗）：版面算完後才讀，不在每幀的回呼裡逼瀏覽器重算（MW-31）
  useEffect(() => {
    const el = svg.current
    const target = el?.parentElement?.querySelector<HTMLElement>(card)
    if (!el || !target) return
    const ro = new ResizeObserver(() => {
      const m = mem.current
      const o = el.getBoundingClientRect()
      const r = target.getBoundingClientRect()
      m.rect = { left: r.left - o.left, top: r.top - o.top, right: r.right - o.left, bottom: r.bottom - o.top }
    })
    ro.observe(el)
    ro.observe(target)
    return () => ro.disconnect()
  }, [card])

  useBodyAnchor(bodyId, (a) => {
    const el = svg.current
    const m = mem.current
    if (!el || !line.current || !dot.current || !tap.current) return
    const hide = () => {
      if (!m.shown) return
      m.shown = false
      el.style.opacity = '0'
    }
    // 只有這一站在場時才算（其他七張卡片是藏起來的）
    if (!a?.visible || voyage.state.station?.key !== bodyId) return hide()
    if (!m.rect) return hide()
    const l = leaderPath(m.rect, { x: a.x, y: a.y, r: a.r })
    if (!l) return hide()
    if (l.d !== m.d) {
      m.d = l.d
      line.current.setAttribute('d', l.d)
      dot.current.setAttribute('transform', `translate(${l.end.x} ${l.end.y})`)
      tap.current.setAttribute('x', String(l.start.x - 3))
      tap.current.setAttribute('y', String(l.start.y - 3))
    }
    if (!m.shown) {
      m.shown = true
      el.style.opacity = ''
    }
  })

  return (
    <svg ref={svg} className="works-leader" aria-hidden="true" style={{ opacity: 0 }}>
      <path ref={line} className="works-leader__line" pathLength={1} />
      <rect ref={tap} className="works-leader__tap" width={6} height={6} />
      <g ref={dot} className="works-leader__end">
        <circle r={7} className="works-leader__halo" />
        <circle r={2.5} className="works-leader__dot" />
      </g>
    </svg>
  )
}
