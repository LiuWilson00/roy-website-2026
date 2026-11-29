/**
 * StarMap：星圖迷你導覽（DESIGN.md §4.7）。一條線上 7 個節點，作品區展開成各星球的小節點，
 * 亮點（＝IRIS）沿線跟著航程移動。桌機固定在右側；手機由頂列的按鈕打開成整頁選單。
 */
import { useEffect, useRef, useState } from 'react'
import { SECTORS } from '../content'
import { useStation, voyage } from '../engine'
import { useLanguage, useLocalize } from '../i18n'

const planetName = (bodyId: string) => bodyId.replace(/^planet-/, '').replace(/-/g, ' ')

export interface StarMapProps {
  /** 手機：是不是打開著 */
  open: boolean
  onClose: () => void
}

export function StarMap({ open, onClose }: StarMapProps) {
  const { t } = useLanguage()
  const l = useLocalize()
  const station = useStation()
  const nav = useRef<HTMLElement | null>(null)
  const dot = useRef<HTMLSpanElement | null>(null)
  const [sectorId, setSectorId] = useState(voyage.state.sectorId)

  useEffect(() => voyage.onSector((s) => setSectorId(s.sectorId)), [])

  // 亮點：依各站的 atVh 在節點之間內插（直接改 transform，不進 state）
  useEffect(() => {
    let stops: { at: number; y: number }[] = []
    const measure = () => {
      const el = nav.current
      if (!el) return
      const top = el.getBoundingClientRect().top
      stops = voyage.state.layout.stations.flatMap((st) => {
        const node = el.querySelector<HTMLElement>(`[data-node="${st.key}"]`) ?? el.querySelector<HTMLElement>(`[data-node="${st.sectorId}"]`)
        if (!node) return []
        const r = node.getBoundingClientRect()
        return [{ at: st.atVh, y: r.top + r.height / 2 - top }]
      })
    }
    const place = () => {
      const d = dot.current
      if (!d || stops.length === 0) return
      const s = voyage.state.s
      let y = stops[0].y
      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i]
        const b = stops[i + 1]
        if (s >= a.at) y = b.at > a.at ? a.y + (b.y - a.y) * Math.min(1, (s - a.at) / (b.at - a.at)) : b.y
      }
      d.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`
    }
    const remeasure = () => {
      measure()
      place()
    }
    // 作品區展開／收合有轉場，等它排完再量
    const timer = window.setTimeout(remeasure, 450)
    remeasure()
    const offFrame = voyage.onFrame(place)
    const offLayout = voyage.onLayout(remeasure)
    window.addEventListener('resize', remeasure)
    return () => {
      window.clearTimeout(timer)
      offFrame()
      offLayout()
      window.removeEventListener('resize', remeasure)
    }
  }, [sectorId, open])

  const go = (key: string) => {
    voyage.goTo(key)
    onClose()
  }

  return (
    <nav ref={nav} className={`starmap${open ? ' is-open' : ''}`} aria-label={t.starMap}>
      <button type="button" className="starmap__close hud-btn" onClick={onClose}>
        {t.closeStarMap}
      </button>
      <span className="starmap__line" aria-hidden="true" />
      <span ref={dot} className="starmap__dot" aria-hidden="true" />
      <ol className="starmap__list">
        {SECTORS.map((def) => {
          const current = def.id === sectorId
          return (
            <li key={def.id} className={current ? 'is-current' : undefined}>
              <button
                type="button"
                className="starmap__node"
                data-node={def.id}
                aria-current={current ? 'step' : undefined}
                onClick={() => go(def.id)}
              >
                <span className="starmap__pip" aria-hidden="true" />
                <span className="starmap__label">
                  <span className="starmap__code" aria-hidden="true">
                    {def.code}
                  </span>{' '}
                  {l(def.name)}
                </span>
              </button>
              {def.id === 'works' && (
                <ol className="starmap__sub">
                  {def.bodies.map((bodyId) => (
                    <li key={bodyId}>
                      <button
                        type="button"
                        className={`starmap__node starmap__node--sub${station?.key === bodyId ? ' is-current' : ''}`}
                        data-node={bodyId}
                        tabIndex={current || open ? 0 : -1}
                        onClick={() => go(bodyId)}
                      >
                        <span className="starmap__pip" aria-hidden="true" />
                        <span className="starmap__label">{planetName(bodyId)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
