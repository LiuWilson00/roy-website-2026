/**
 * 04 works｜作品星系（Featured）— 佔位。MW-6 接手：這個資料夾裡的東西都可以改，id 與預設匯出的形狀不要變。
 * 示範：每顆星球一站（station key＝BodyId）、useEnterTimeline 的 station 選項、case study 覆蓋層與深連結。
 * 怎麼寫一個區域：docs/redesign/ENGINE.md。
 */
import { useRef } from 'react'
import type { BodyId } from '../../content'
import { featuredProjects, getSector, site } from '../../content'
import {
  BODY_ANCHORS,
  bodyAccent,
  bodySlug,
  sectorTitleId,
  useEnterTimeline,
  useHashRoute,
  useTier,
  type SectorModule,
} from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { CaseOverlay, GlassPanel, MagneticButton } from '../../ui'
import { strings } from './strings'

const def = getSector('works')
const projectOf = (bodyId: BodyId) => featuredProjects.find((p) => p.body === bodyId)
const slugOf = (bodyId: BodyId) => projectOf(bodyId)?.slug ?? bodySlug(bodyId)
const nameOf = (bodyId: BodyId) => bodySlug(bodyId).replace(/-/g, ' ').toUpperCase()

function PlanetCard({ bodyId, index }: { bodyId: BodyId; index: number }) {
  const { language, t } = useLanguage()
  const l = useLocalize()
  const { openCase } = useHashRoute()
  const scope = useRef<HTMLDivElement | null>(null)
  const project = projectOf(bodyId)
  // 面板放在星球的另一側
  const side = BODY_ANCHORS[bodyId].side === 1 ? 'left' : 'right'

  useEnterTimeline(
    scope,
    ({ frame, text, visual }) => {
      frame('.js-frame')
      text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
      visual('.js-card')
    },
    { station: bodyId, deps: [language] },
  )

  return (
    <div ref={scope} className={`sector-layout sector-layout--${side} works-card`} data-station={bodyId}>
      <GlassPanel label={`// SECTOR ${def.code} · PLANET ${String(index + 1).padStart(2, '0')}`} code={`${def.code}-${String.fromCharCode(65 + index)}`}>
        <h3 key={language} className="js-title text-title font-display" style={{ color: bodyAccent(bodyId, def.accent) }}>
          {project ? l(project.title) : nameOf(bodyId)}
        </h3>
        <p className="js-body text-lead text-dim">{project ? l(project.tagline) : strings[language].pending}</p>
        {project && (
          <p className="js-body font-hud text-hud text-faint">
            {l(project.role)} · {project.stack.slice(0, 5).join(' / ')}
          </p>
        )}
        <div className="js-card sector-actions">
          <MagneticButton onClick={() => openCase(slugOf(bodyId))}>{t.viewCase}</MagneticButton>
        </div>
      </GlassPanel>
    </div>
  )
}

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  const flat = useTier() === 'static'
  return (
    <div className={flat ? 'works-stack works-stack--flat' : 'works-stack'}>
      <h2 id={sectorTitleId('works')} className={flat ? 'text-display font-display' : 'sr-only'}>
        {l(site.sectors.works.title)}
      </h2>
      {def.bodies.map((bodyId, i) => (
        <PlanetCard key={bodyId} bodyId={bodyId} index={i} />
      ))}
      <CaseOverlay label={(slug) => slug}>
        {(slug) => (
          <article className="case-placeholder">
            <p className="font-hud text-hud text-faint">// CASE STUDY · {slug.toUpperCase()}</p>
            <h2 className="text-display font-display">{slug.replace(/-/g, ' ')}</h2>
            <p className="text-lead text-dim">{strings[language].caseNote}</p>
          </article>
        )}
      </CaseOverlay>
    </div>
  )
}

const sector: SectorModule = { id: 'works', Dom }
export default sector
