/**
 * 05 belt｜小行星帶（Archive）。MW-6。
 * 每個舊專案一顆石頭（DOM／SVG，畫在 3D 小行星帶上面，沒有 3D 也看得到）：大小依年份，
 * hover／focus／點擊 → 左側面板顯示摘要；分類篩選讓其他石頭變暗；可切到清單檢視（手機與 static 預設清單）。
 * 博弈類用同一種暗色調、不特別標示、不放連結與截圖（只有專屬的抽象插圖，不出現品牌）。
 */
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { getSector, site, type Project } from '../../content'
import { archiveProjects, getCover } from '../../content/catalog'
import { gsap, guide, motion, sectorTitleId, useEnterTimeline, useSectorProgress, useTier, type SectorModule } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { BeltIllustration, glyphKindOf } from '../../illustrations'
import { GlassPanel } from '../../ui'
import { BELT_FILTERS, beltLayout, matchesFilter, sortByRecency, yearOf, type BeltFilter } from './layout'
import { strings } from './strings'
import './belt.css'

const def = getSector('belt')
const projects = sortByRecency(archiveProjects)
const rocks = beltLayout(projects)
const bySlug = new Map(projects.map((p) => [p.slug, p]))

const useIsNarrow = () => {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 899px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 899px)')
    const on = () => setNarrow(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return narrow
}

const periodText = (p: Project, now: string) => {
  const start = p.period.start.slice(0, 4)
  const end = p.period.end === 'present' ? now : p.period.end.slice(0, 4)
  return start === end ? start : `${start} — ${end}`
}

/** 摘要用的小圖：可公開的截圖當封面；匿名或沒有素材的畫該專案的專屬插圖（MW-15） */
function Thumb({ project }: { project: Project }) {
  const { language } = useLanguage()
  const l = useLocalize()
  const cover = getCover(project.slug)
  if (cover) {
    return (
      <div className="belt-thumb">
        <img src={cover.kind === 'video' ? cover.poster : cover.src} alt={l(cover.alt)} width={cover.width} height={cover.height} loading="lazy" decoding="async" />
      </div>
    )
  }
  return (
    <div className="belt-thumb belt-thumb--glyph">
      <Suspense fallback={null}>
        <BeltIllustration key={project.slug} slug={project.slug} fallback={glyphKindOf(project)} accent={def.accent} lang={language} label={`${l(project.title)} ${strings[language].illustration}`} />
      </Suspense>
    </div>
  )
}

function Summary({ project }: { project: Project }) {
  const { language } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  return (
    <div className="belt-summary">
      <Thumb project={project} />
      <p className="font-hud text-hud belt-summary__meta">
        {periodText(project, s.now)} · {l(project.role)}
      </p>
      <h3 className="text-title font-display belt-summary__title">{l(project.title)}</h3>
      <p className="text-dim">{l(project.tagline)}</p>
      <ul className="belt-summary__points text-small text-dim">
        {project.highlights.slice(0, 1).map((h) => (
          <li key={h.en}>{l(h)}</li>
        ))}
      </ul>
      <ul className="belt-tags font-hud text-hud" aria-label={s.stack}>
        {project.stack.slice(0, 5).map((tech) => (
          <li key={tech}>{tech}</li>
        ))}
      </ul>
      <a className="belt-more font-hud text-hud" href={`#works/${project.slug}`}>
        {s.more} →
      </a>
    </div>
  )
}

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  const tier = useTier()
  const narrow = useIsNarrow()
  const flat = tier === 'static'
  const scope = useRef<HTMLDivElement | null>(null)
  const field = useRef<HTMLDivElement | null>(null)
  const [filter, setFilter] = useState<BeltFilter>('all')
  const [wantList, setWantList] = useState(false)
  const [pinned, setPinned] = useState<string>(projects[0]?.slug ?? '')
  const [hovered, setHovered] = useState<string | null>(null)
  const listView = wantList || narrow || flat
  const active = bySlug.get(hovered ?? pinned) ?? projects[0]
  const visible = useMemo(() => projects.filter((p) => matchesFilter(p, filter)), [filter])

  useEnterTimeline(
    scope,
    ({ frame, text, visual, tl }) => {
      frame('.js-frame')
      text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
      visual('.js-card')
      const els = scope.current?.querySelectorAll('.js-rock')
      if (els?.length) {
        tl.fromTo(
          els,
          { opacity: 0, scale: 0.4 },
          { opacity: 1, scale: 1, duration: motion.dur.base, stagger: { each: motion.stagger.grid, from: 'center' } },
          'visual',
        )
      }
    },
    { deps: [language, listView] },
  )

  // 捲動視差：整片石頭跟著進度橫移，近的移得多（--depth）
  useSectorProgress('belt', (p) => {
    field.current?.style.setProperty('--belt-p', (0.5 - p).toFixed(3))
  })

  const point = (slug: string | null) => {
    setHovered(slug)
    guide.focus(slug ? 'asteroid-belt' : null)
  }
  useEffect(() => () => guide.focus(null), [])

  const onRockEnter = (e: React.PointerEvent<HTMLButtonElement>, slug: string) => {
    if (e.pointerType === 'touch') return
    point(slug)
    gsap.to(e.currentTarget.firstElementChild, { scale: 1.14, duration: motion.dur.micro, ease: motion.ease.enter, overwrite: true })
  }
  const onRockLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    point(null)
    gsap.to(e.currentTarget.firstElementChild, { scale: 1, duration: motion.dur.base, ease: motion.ease.spring, overwrite: true })
  }

  return (
    <div ref={scope} className={`belt${listView ? ' belt--list' : ''}${flat ? ' belt--flat' : ''}`}>
      <div className="belt-side">
        <GlassPanel label={`// SECTOR ${def.code} · ${def.name.en.toUpperCase()}`} code={`${def.code}-A`} className="belt-panel">
          <h2 key={language} id={sectorTitleId('belt')} className="js-title sector-title font-display">
            {l(site.sectors.belt.title)}
          </h2>
          <p className="js-body text-dim belt-lead">{l(site.sectors.belt.lead)}</p>
          <div className="js-card belt-controls">
            <div className="belt-chips" role="group" aria-label={s.filterLabel}>
              {BELT_FILTERS.map((f) => (
                <button key={f} type="button" className="hud-btn" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {s.filters[f]}
                  <span className="belt-chips__n">{projects.filter((p) => matchesFilter(p, f)).length}</span>
                </button>
              ))}
            </div>
            {!narrow && !flat && (
              <div className="belt-chips" role="group" aria-label={s.viewLabel}>
                <button type="button" className="hud-btn" aria-pressed={!wantList} onClick={() => setWantList(false)}>
                  {s.viewField}
                </button>
                <button type="button" className="hud-btn" aria-pressed={wantList} onClick={() => setWantList(true)}>
                  {s.viewList}
                </button>
              </div>
            )}
          </div>
          {!listView && active && (
            <div className="js-card" aria-live="polite">
              <Summary key={active.slug} project={active} />
            </div>
          )}
        </GlassPanel>
      </div>

      {listView ? (
        <div className="belt-list js-card" data-lenis-prevent={flat ? undefined : true}>
          <table>
            <caption className="sr-only">{s.listCaption}</caption>
            <thead className="font-hud text-hud">
              <tr>
                <th scope="col">{s.year}</th>
                <th scope="col">{s.project}</th>
                <th scope="col" className="belt-list__wide">
                  {s.role}
                </th>
                <th scope="col" className="belt-list__wide">
                  {s.stack}
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.slug}>
                  <td className="font-hud text-hud belt-list__year">{yearOf(p)}</td>
                  <th scope="row">
                    <a href={`#works/${p.slug}`} className="belt-list__name">
                      {l(p.title)}
                    </a>
                    <span className="text-small text-dim">{l(p.tagline)}</span>
                  </th>
                  <td className="text-small text-dim belt-list__wide">{l(p.role)}</td>
                  <td className="font-hud text-hud text-faint belt-list__wide">{p.stack.slice(0, 4).join(' / ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={field} className="belt-field">
          {/* 石頭的明暗：跟 3D 場景同一個光向（左上前方） */}
          <svg className="belt-defs" width="0" height="0" aria-hidden="true">
            <defs>
              <radialGradient id="belt-lit" cx="0.32" cy="0.26" r="0.85">
                <stop offset="0" stopColor="#b9ad9b" />
                <stop offset="0.45" stopColor="#6d655c" />
                <stop offset="1" stopColor="#1b1a20" />
              </radialGradient>
              <radialGradient id="belt-lit-dark" cx="0.32" cy="0.26" r="0.85">
                <stop offset="0" stopColor="#7d7a86" />
                <stop offset="0.45" stopColor="#403e4a" />
                <stop offset="1" stopColor="#131319" />
              </radialGradient>
            </defs>
          </svg>
          {rocks.map((rock) => {
            const p = bySlug.get(rock.slug)
            if (!p) return null
            const dim = !matchesFilter(p, filter)
            const on = active?.slug === rock.slug
            return (
              <button
                key={rock.slug}
                type="button"
                className={`belt-rock js-rock${rock.dark ? ' belt-rock--dark' : ''}${dim ? ' is-dim' : ''}${on ? ' is-on' : ''}`}
                style={{
                  left: `${rock.x * 100}%`,
                  top: `${rock.y * 100}%`,
                  width: rock.size,
                  height: rock.size,
                  margin: -rock.size / 2,
                  ['--depth' as string]: rock.depth,
                  ['--delay' as string]: `${rock.delay}s`,
                }}
                data-slug={rock.slug}
                aria-pressed={pinned === rock.slug}
                aria-label={`${l(p.title)}（${yearOf(p)}）`}
                tabIndex={dim ? -1 : 0}
                onPointerEnter={(e) => onRockEnter(e, rock.slug)}
                onPointerLeave={onRockLeave}
                onFocus={() => point(rock.slug)}
                onBlur={() => point(null)}
                onClick={() => setPinned(rock.slug)}
              >
                <span className="belt-rock__body">
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <polygon className="belt-rock__fill" points={rock.points} />
                    <polygon className="belt-rock__line" points={rock.points} />
                    {rock.craters.map(([x, y, r], i) => (
                      <g key={i} className="belt-rock__crater">
                        <circle cx={x} cy={y} r={r} />
                        <path d={`M${x - r} ${y}A${r} ${r} 0 0 0 ${x + r} ${y}`} />
                      </g>
                    ))}
                  </svg>
                </span>
                <span className="belt-rock__label font-hud" aria-hidden="true">
                  {l(p.title)} · {yearOf(p)}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

const sector: SectorModule = { id: 'belt', Dom }
export default sector
