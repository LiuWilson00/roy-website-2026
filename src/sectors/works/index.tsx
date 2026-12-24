/**
 * 04 works｜作品星系（Featured）。MW-6。
 * 每顆星球一站：HUD 卡（專案名、定位、角色／期間、已確認的數字、技術）＋星球上的鎖定環（點了展開 case study）。
 * case study 的內容（CaseStudy.tsx）與插圖都是 lazy chunk，不進首屏。
 * 怎麼寫一個區域：docs/redesign/ENGINE.md。
 */
import { lazy, Suspense, useEffect, useRef } from 'react'
import type { BodyId, Project } from '../../content'
import { getSector, site } from '../../content'
import { confirmedMetrics, featuredProjects, getProject } from '../../content/catalog'
import {
  BODY_ANCHORS,
  bodyAccent,
  bodySlug,
  motion,
  sectorTitleId,
  useBodyAnchor,
  useEnterTimeline,
  useHashRoute,
  useTier, voyage,
  type SectorModule,
} from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { BodyPoster, CaseOverlay, ClickSpark, GlassPanel, MagneticButton } from '../../ui'
import { formatPeriod } from './format'
import { LeaderLine } from './LeaderLine'
import { MetricValue } from './MetricValue'
import { strings } from './strings'
import './works.css'

const CaseStudy = lazy(() => import('./CaseStudy'))

// MW-14：鎖定環的 MorphSVG（lazy chunk，第一次有星球到站才載）
type LockMorph = typeof import('./lockMorph')
let lockMorph: LockMorph | null = null
let lockMorphLoading: Promise<LockMorph> | null = null
const loadLockMorph = (): Promise<LockMorph> =>
  (lockMorphLoading ??= import('./lockMorph').then((m) => (lockMorph = m)))
/** 圓（r 48）：跟 lockMorph.ts 的 LOCK_SHAPES.circle 同一條，MorphSVG 從這裡變形 */
const LOCK_CIRCLE = 'M50 2A48 48 0 0 1 98 50A48 48 0 0 1 50 98A48 48 0 0 1 2 50A48 48 0 0 1 50 2Z'

const def = getSector('works')
const projectOf = (bodyId: BodyId): Project | undefined => featuredProjects.find((p) => p.body === bodyId)

/** 星球上的鎖定環：跟著天體在螢幕上的位置，點了展開 case study。沒有 3D（static tier）時不畫 */
function PlanetLock({ bodyId, label, present, onOpen }: { bodyId: BodyId; label: string; present: boolean; onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement | null>(null)
  const orbit = useRef<SVGPathElement | null>(null)
  const drawn = useRef({ size: 0, on: true })
  // 到站：菱形（搜尋中）收成圓（鎖定）
  useEffect(() => {
    if (!present) return
    let alive = true
    loadLockMorph()
      .then((m) => {
        if (alive && orbit.current) m.morphLock(orbit.current, 'circle', 'seek')
      })
      .catch(() => undefined) // 載不到就維持圓形
    return () => {
      alive = false
    }
  }, [present])
  const morph = (to: 'circle' | 'frame') => {
    if (orbit.current) lockMorph?.morphLock(orbit.current, to)
  }
  useBodyAnchor(bodyId, (a) => {
    const el = ref.current
    if (!el) return
    const d = drawn.current
    if (!a?.visible) {
      if (!d.on) return
      d.on = false
      el.style.opacity = '0'
      el.style.pointerEvents = 'none'
      return
    }
    // 星球很近時環不要大過畫面
    const size = Math.min(Math.max(88, a.r * 2.3), voyage.state.vhPx * 62)
    if (!d.on || !d.size) {
      d.on = true
      el.style.opacity = ''
      el.style.pointerEvents = ''
    }
    // 讀 innerHeight、每幀寫寬高都會逼瀏覽器重算版面：大小有變才寫（MW-31）
    if (Math.abs(size - d.size) > 0.5) {
      d.size = size
      el.style.width = `${size}px`
      el.style.height = `${size}px`
    }
    el.style.transform = `translate3d(${a.x - size / 2}px, ${a.y - size / 2}px, 0)`
  })
  return (
    <button
      ref={ref}
      type="button"
      className="works-lock"
      onClick={onOpen}
      onPointerEnter={() => morph('frame')}
      onPointerLeave={() => morph('circle')}
      onFocus={() => morph('frame')}
      onBlur={() => morph('circle')}
      aria-label={label}
      tabIndex={-1}
      style={{ opacity: 0 }}
    >
      <svg className="works-lock__ring" viewBox="0 0 100 100" aria-hidden="true">
        <path ref={orbit} d={LOCK_CIRCLE} className="works-lock__orbit" />
        <path d="M50 0v7M100 50h-7M50 100v-7M0 50h7" className="works-lock__tick" />
      </svg>
      <span className="works-lock__label font-hud" aria-hidden="true">
        {label}
      </span>
    </button>
  )
}

function PlanetCard({ bodyId, index, total }: { bodyId: BodyId; index: number; total: number }) {
  const { language, t } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  const tier = useTier()
  const { openCase } = useHashRoute()
  const scope = useRef<HTMLDivElement | null>(null)
  const project = projectOf(bodyId)
  const slug = project?.slug ?? bodySlug(bodyId)
  const accent = bodyAccent(bodyId, def.accent)
  // 面板放在星球的另一側
  const side = BODY_ANCHORS[bodyId].side === 1 ? 'left' : 'right'
  const metrics = project ? confirmedMetrics(project).slice(0, 3) : []

  const present = useEnterTimeline(
    scope,
    ({ frame, text, visual, tl }) => {
      frame('.js-frame')
      // 引線：框線描完接著從卡片描到星球
      const leader = scope.current?.querySelector('.works-leader')
      if (leader) {
        tl.fromTo(leader.querySelector('.works-leader__line'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: motion.dur.base }, 'text')
        tl.fromTo(leader.querySelectorAll('.works-leader__end, .works-leader__tap'), { opacity: 0 }, { opacity: 1, duration: motion.dur.fast }, 'text+=0.3')
      }
      text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
      visual('.js-card')
    },
    { station: bodyId, deps: [language] },
  )

  const no = String(index + 1).padStart(2, '0')
  return (
    <div ref={scope} className="works-planet" data-station={bodyId} style={{ ['--planet-accent' as string]: accent, ['--c-accent' as string]: accent }}>
      {tier === 'static' && <BodyPoster body={bodyId} className={`works-planet__poster works-planet__poster--${side === 'left' ? 'right' : 'left'}`} />}
      {/* 鎖定環放在面板前面（DOM 順序）：重疊時面板在上 */}
      {tier !== 'static' && <PlanetLock bodyId={bodyId} label={`${s.lock} · ${no} · ${s.openCase}`} present={present} onOpen={() => openCase(slug)} />}
      {tier !== 'static' && <LeaderLine bodyId={bodyId} />}
      <div className={`sector-layout sector-layout--${side}`}>
        <GlassPanel label={`// SECTOR ${def.code} · PLANET ${no} / ${String(total).padStart(2, '0')}`} code={`${def.code}-${String.fromCharCode(65 + index)}`} className="works-card">
          <h3 key={language} className="js-title text-title font-display works-card__title">
            {project ? l(project.title) : bodySlug(bodyId).replace(/-/g, ' ').toUpperCase()}
          </h3>
          {project && (
            <>
              <p className="js-body text-lead text-dim works-card__tagline">{l(project.tagline)}</p>
              <dl className="js-body works-card__meta font-hud text-hud">
                <div>
                  <dt>{s.role}</dt>
                  <dd>{l(project.role)}</dd>
                </div>
                <div>
                  <dt>{s.period}</dt>
                  <dd>{formatPeriod(project.period, s.now)}</dd>
                </div>
              </dl>
              {metrics.length > 0 && (
                <ul className="works-card__metrics">
                  {metrics.map((m) => (
                    <li key={m.label.en} className="js-card">
                      <MetricValue metric={m} play={present} className="works-card__num font-display" />
                      <span className="works-card__num-label text-small text-dim">{l(m.label)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <ul className="js-card works-tags font-hud text-hud" aria-label="Tech stack">
                {project.stack.slice(0, 6).map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            </>
          )}
          <div className="js-card sector-actions">
            <ClickSpark>
              <MagneticButton href={`#works/${slug}`}>{t.viewCase}</MagneticButton>
            </ClickSpark>
          </div>
        </GlassPanel>
      </div>
    </div>
  )
}

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  const flat = useTier() === 'static'
  const s = strings[language]
  return (
    <div className={flat ? 'works-stack works-stack--flat' : 'works-stack'}>
      <h2 id={sectorTitleId('works')} className={flat ? 'text-display font-display' : 'sr-only'}>
        {l(site.sectors.works.title)}
      </h2>
      {def.bodies.map((bodyId, i) => (
        <PlanetCard key={bodyId} bodyId={bodyId} index={i} total={def.bodies.length} />
      ))}
      <CaseOverlay
        label={(slug) => {
          const p = getProject(slug)
          return p ? `${s.caseStudy}：${l(p.title)}` : slug
        }}
      >
        {(slug) => (
          <Suspense fallback={<p className="font-hud text-hud text-faint">{s.loading}</p>}>
            <CaseStudy key={slug} slug={slug} />
          </Suspense>
        )}
      </CaseOverlay>
    </div>
  )
}

const sector: SectorModule = { id: 'works', Dom }
export default sector
