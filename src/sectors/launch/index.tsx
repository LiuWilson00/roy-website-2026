/**
 * 00 launch｜啟航（Hero）— DESIGN.md §4.2。
 * 開機序列：HUD 角框描出 → 名字逐字 → 標語／按鈕；3D 那邊（Scene.tsx）粒子聚成虹膜環、鎖進 IRIS 的鏡頭。
 * 名字與標語是 LCP 元素：只靠 DOM，不等 3D。
 */
import { lazy, useRef } from 'react'
import { getSector, site } from '../../content'
import { sectorTitleId, useEnterTimeline, type SectorModule } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { ClickSpark, MagneticButton } from '../../ui'
import { strings } from './strings'
import './launch.css'

const def = getSector('launch')
const CORNERS = ['tl', 'tr', 'bl', 'br'] as const

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  const scope = useRef<HTMLDivElement | null>(null)

  useEnterTimeline(
    scope,
    ({ frame, text, visual }) => {
      frame('.js-frame')
      text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
      visual('.js-card')
    },
    { deps: [language] },
  )

  return (
    <div ref={scope} className="launch">
      {/* 第 1 拍：四個角的 HUD 框線 */}
      <div className="launch__frame js-frame" aria-hidden="true">
        {CORNERS.map((c) => (
          <svg key={c} className={`launch__corner launch__corner--${c}`} viewBox="0 0 56 56">
            <path className="hud-line" d="M1,24 V1 H24" />
            <path className="hud-line launch__corner-tick" d="M8,8 H16" />
          </svg>
        ))}
        <span className="launch__coord launch__coord--tl font-hud">{`// SECTOR ${def.code} · ${def.name.en}`}</span>
        <span className="launch__coord launch__coord--br font-hud">{s.coord}</span>
      </div>

      <div className="launch__copy">
        <p key={`k-${language}`} className="launch__role js-kicker font-hud">
          {l(site.hero.role)}
        </p>
        <h1 key={language} id={sectorTitleId('launch')} className="launch__name js-title font-display">
          {site.hero.name}
        </h1>
        <p className="launch__headline js-body font-display">{l(site.hero.headline)}</p>
        <p className="launch__sub js-body text-dim">{l(site.hero.sub)}</p>
        <div className="launch__actions js-card sector-actions">
          <ClickSpark>
            <MagneticButton href="#origin">{l(site.hero.cta)}</MagneticButton>
          </ClickSpark>
          <MagneticButton variant="ghost" href={`/resume/resume-${language}.pdf`} download>
            {s.resume}
          </MagneticButton>
          <a className="launch__contact font-hud" href="#signal">
            {s.contact} <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>

      <a className="launch__hint js-card font-hud" href="#origin" aria-label={s.hint}>
        <span aria-hidden="true">{s.hintShort}</span>
        <i className="launch__hint-line" aria-hidden="true" />
      </a>
    </div>
  )
}

const sector: SectorModule = { id: 'launch', Dom, Scene: lazy(() => import('./Scene')) }
export default sector
