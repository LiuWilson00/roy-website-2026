/**
 * 03 constellation｜星座（Skills）— DESIGN.md §4.2。
 * 四個星座（Frontend／Backend／DevOps／AI），每顆星一項技術，連線用 DrawSVG 描出。
 * 左邊玻璃卡：群組分頁（年資 CountUp）＋亮點＋技術標籤；hover 技術名稱 ↔ 對應的星變亮。
 * 星座圖是 DOM 的 SVG（不靠 3D，static tier 與手機都看得到）；背景的星雲由引擎畫。
 * 手機：星座圖縮成卡片上方的小圖，只畫目前那個星座。
 */
import { useMemo, useRef, useState } from 'react'
import { getSector, site, skills } from '../../content'
import { motion, sectorTitleId, useEnterTimeline, useStationPresent, useTier, type SectorModule } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { CountUp, GlassPanel, Marquee } from '../../ui'
import { useIsMobile, useManualOverride, usePinStep } from '../trail/kit'
import { CANVAS, layoutStars, type Star } from './config'
import { strings } from './strings'
import './constellation.css'

const def = getSector('constellation')
const STAR_R = { 1: 9, 2: 6.5, 3: 4.5 } as const
const ALL_TECH = skills.flatMap((g) => g.technologies)

/** '7+' → { value: 7, suffix: '+' } */
const parseYears = (y: string): { value: number; suffix: string } => {
  const m = /^(\d+)(.*)$/.exec(y.trim())
  return m ? { value: Number(m[1]), suffix: m[2] } : { value: 0, suffix: y }
}

const labelProps = (s: Star): { dx: number; dy: number; anchor: 'start' | 'end' | 'middle' } => {
  const r = STAR_R[s.mag] + 9
  if (s.label === 'left') return { dx: -r, dy: 5, anchor: 'end' }
  if (s.label === 'top') return { dx: 0, dy: -r - 2, anchor: 'middle' }
  if (s.label === 'bottom') return { dx: 0, dy: r + 13, anchor: 'middle' }
  return { dx: r, dy: 5, anchor: 'start' }
}

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  const flat = useTier() === 'static'
  const mobile = useIsMobile()
  const present = useStationPresent('constellation')
  const scope = useRef<HTMLDivElement | null>(null)
  const [hot, setHot] = useState<string | null>(null)

  // 桌機：捲動依序點亮各個星座；手機釘住的捲動太短，只用點的
  const step = usePinStep('constellation', mobile ? 1 : skills.length)
  const [manual, setManual] = useManualOverride(step)
  const current = Math.min(skills.length - 1, manual ?? step)

  const groups = useMemo(() => skills.map((g) => ({ group: g, ...layoutStars(g.id, g.technologies) })), [])
  const active = groups[current]
  // 手機只畫目前的星座、取景縮到它
  const viewBox = (mobile && !flat ? active.box : CANVAS).join(' ')

  useEnterTimeline(
    scope,
    ({ frame, text, visual, tl }) => {
      frame('.js-frame')
      text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
      visual('.js-card')
      // 主視覺：連線描出、星從中心往外亮起
      tl.fromTo('.js-link', { drawSVG: '0%' }, { drawSVG: '100%', duration: motion.dur.slow, stagger: motion.stagger.grid }, 'visual')
      tl.fromTo(
        '.js-star',
        { opacity: 0, scale: 0, transformOrigin: '50% 50%' },
        { opacity: 1, scale: 1, duration: motion.dur.base, stagger: { each: motion.stagger.grid, from: 'center' } },
        'visual',
      )
    },
    { deps: [language, mobile] },
  )

  return (
    <div ref={scope} className="constellation">
      <div className="constellation__panel">
        <GlassPanel label={`// SECTOR ${def.code} · ${def.name.en}`} code={`${def.code}-A`}>
          <h2 key={language} id={sectorTitleId('constellation')} className="js-title sector-title constellation__title font-display">
            {l(site.sectors.constellation.title)}
          </h2>
          <p className="constellation__lead js-body text-dim">{l(site.sectors.constellation.lead)}</p>

          {/* 群組分頁：名稱＋年資 */}
          {!flat && (
            <div className="constellation__tabs js-card" role="group" aria-label={s.groups}>
              {groups.map(({ group }, i) => {
                const y = parseYears(group.years)
                return (
                  <button key={group.id} type="button" className="constellation__tab" aria-pressed={current === i} onClick={() => setManual(i)}>
                    <span className="constellation__tab-name font-hud">{l(group.name)}</span>
                    <span className="constellation__years font-display">
                      <CountUp value={y.value} suffix={y.suffix} play={present} />
                      <small className="font-hud">{s.years}</small>
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <div className="constellation__groups js-card">
            {groups.map(({ group }, i) => (
              <section
                key={group.id}
                className="constellation__group"
                data-active={current === i || undefined}
                aria-label={l(group.name)}
                // Tab 進到沒輪到的群組（只是透明，焦點進得去）就切過去（MW-10）
                onFocus={() => current !== i && setManual(i)}
              >
                {flat && (
                  <h3 className="constellation__group-name font-display">
                    {l(group.name)} <small className="font-hud">{group.years} {s.years}</small>
                  </h3>
                )}
                <ul className="constellation__highlights" aria-label={s.highlights}>
                  {group.highlights.map((h) => (
                    <li key={h.en}>{l(h)}</li>
                  ))}
                </ul>
                <ul className="constellation__chips font-hud" aria-label={s.stack}>
                  {group.technologies.map((t) => (
                    <li key={t}>
                      <button
                        type="button"
                        className="constellation__chip"
                        data-hot={hot === t || undefined}
                        onPointerEnter={() => setHot(t)}
                        onPointerLeave={() => setHot(null)}
                        onFocus={() => setHot(t)}
                        onBlur={() => setHot(null)}
                      >
                        {t}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </GlassPanel>
      </div>

      {/* 星座圖（裝飾＋互動；等價的清單就是左邊的技術標籤） */}
      <svg className="constellation__map js-card" viewBox={viewBox} role="img" aria-label={s.map} preserveAspectRatio="xMidYMid meet">
        {groups.map(({ group, stars, links }, i) => {
          if (mobile && !flat && i !== current) return null
          return (
            <g key={group.id} className="constellation__figure" data-active={current === i || flat || undefined}>
              <text className="constellation__figure-name font-hud" x={stars[0].x} y={Math.min(...stars.map((st) => st.y)) - 52} textAnchor="middle">
                {l(group.name)}
              </text>
              {links.map(([a, b]) => (
                <line
                  key={`${a.name}-${b.name}`}
                  className="constellation__link js-link"
                  data-hot={hot === a.name || hot === b.name || undefined}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                />
              ))}
              {stars.map((st) => {
                const lp = labelProps(st)
                return (
                  <g
                    key={st.name}
                    className="constellation__star"
                    data-hot={hot === st.name || undefined}
                    onPointerEnter={() => {
                      setHot(st.name)
                      if (current !== i) setManual(i)
                    }}
                    onPointerLeave={() => setHot(null)}
                  >
                    {/* 好點的範圍 */}
                    <circle className="constellation__hit" cx={st.x} cy={st.y} r={22} />
                    <g className="js-star">
                      <circle className="constellation__halo" cx={st.x} cy={st.y} r={STAR_R[st.mag] * 2.6} />
                      <circle className="constellation__dot" cx={st.x} cy={st.y} r={STAR_R[st.mag]} />
                    </g>
                    <text className="constellation__label font-hud" x={st.x + lp.dx} y={st.y + lp.dy} textAnchor={lp.anchor}>
                      {st.name}
                    </text>
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>

      {!flat && !mobile && <Marquee className="constellation__marquee js-card font-hud" items={ALL_TECH} speed={32} />}
    </div>
  )
}

const sector: SectorModule = { id: 'constellation', Dom }
export default sector
