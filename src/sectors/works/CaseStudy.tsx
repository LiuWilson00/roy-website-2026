/**
 * Case study 的內容（DESIGN.md §4.5），畫在 src/ui 的 CaseOverlay 殼裡。lazy chunk。
 * 由上到下：標題區 → 數字列 → 主題插圖 → 我負責的範圍 → 問題 → 做法（文字與素材左右交錯）→ 架構圖 → 成果 → 畫面輪播 → 連結 → 上一個／下一個。
 * featured 與 archive 共用：archive 沒有 story，只有重點＋畫面。
 */
import { Suspense, useEffect, useRef, useState } from 'react'
import type { MediaItem, Project } from '../../content'
import { confirmedMetrics } from '../../content/catalog'
import { archiveProjects, featuredProjects, getMedia, getProject } from '../../content/full'
import { gsap, motion, useGSAP, useReducedMotion } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { BeltIllustration, glyphKindOf, themeIllustrations } from '../../illustrations'
import { ArchDiagram } from '../../illustrations/ArchDiagram'
import { archSpecs } from '../../illustrations/archSpecs'
import { HudFrame, MagneticButton, TiltCard } from '../../ui'
import { formatPeriod } from './format'
import { MediaFigure } from './MediaFigure'
import { MetricValue } from './MetricValue'
import { strings, type WorksStrings } from './strings'
import './case.css'

/** 區塊捲進覆蓋層的視窗時淡入上移一次 */
function useReveal(scope: React.RefObject<HTMLElement | null>, deps: readonly unknown[]) {
  const reduced = useReducedMotion()
  useGSAP(
    () => {
      const root = scope.current
      if (!root || reduced) return
      const items = Array.from(root.querySelectorAll<HTMLElement>('.js-reveal'))
      gsap.set(items, { autoAlpha: 0, y: motion.exitShift })
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue
            io.unobserve(e.target)
            gsap.to(e.target, { autoAlpha: 1, y: 0, duration: motion.dur.base, ease: motion.ease.enter })
          }
        },
        { threshold: 0.12 },
      )
      items.forEach((el) => io.observe(el))
      return () => io.disconnect()
    },
    { dependencies: [reduced, ...deps], scope, revertOnUpdate: true },
  )
}

function SectionTitle({ no, children }: { no: string; children: string }) {
  return (
    <h3 className="case-h font-hud">
      <span className="case-h__no" aria-hidden="true">
        {no}
      </span>
      {children}
    </h3>
  )
}

/** 畫面輪播：水平 scroll-snap＋上一張／下一張 */
function Gallery({ items, title, s }: { items: MediaItem[]; title: string; s: WorksStrings }) {
  const track = useRef<HTMLDivElement | null>(null)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const el = track.current
    if (!el) return
    const onScroll = () => {
      const slides = Array.from(el.children) as HTMLElement[]
      const center = el.scrollLeft + el.clientWidth / 2
      let best = 0
      slides.forEach((slide, i) => {
        if (Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center) < Math.abs(slides[best].offsetLeft + slides[best].offsetWidth / 2 - center)) best = i
      })
      setIndex(best)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  const go = (dir: number) => {
    const el = track.current
    const target = el?.children[Math.max(0, Math.min(items.length - 1, index + dir))] as HTMLElement | undefined
    if (!el || !target) return
    el.scrollTo({ left: target.offsetLeft - (el.clientWidth - target.offsetWidth) / 2, behavior: 'smooth' })
  }

  return (
    <div className="case-gallery">
      <div ref={track} className="case-gallery__track" tabIndex={0} role="group" aria-label={s.gallery}>
        {items.map((item) => (
          <MediaFigure key={item.id} item={item} title={title} className="case-gallery__slide" />
        ))}
      </div>
      {items.length > 1 && (
        <div className="case-gallery__nav font-hud text-hud">
          <button type="button" className="hud-btn" onClick={() => go(-1)} disabled={index === 0} aria-label={s.prev}>
            ←
          </button>
          <span aria-live="polite">
            {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
          <button type="button" className="hud-btn" onClick={() => go(1)} disabled={index === items.length - 1} aria-label={s.next}>
            →
          </button>
        </div>
      )}
    </div>
  )
}

function Illustration({ children }: { children: React.ReactNode }) {
  return (
    <div className="case-figure js-reveal">
      <HudFrame />
      <Suspense fallback={<div className="case-figure__placeholder" />}>{children}</Suspense>
    </div>
  )
}

export default function CaseStudy({ slug }: { slug: string }) {
  const { language } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  const scope = useRef<HTMLElement | null>(null)
  const project = getProject(slug)
  useReveal(scope, [slug, language])
  // 換到上一個／下一個案例時回到頂端
  useEffect(() => {
    scope.current?.closest('.case-overlay')?.scrollTo(0, 0)
  }, [slug])

  if (!project) {
    return (
      <article className="case">
        <p className="font-hud text-hud text-faint">// 404 · {slug}</p>
        <h2 className="text-display font-display">{s.notFound}</h2>
        <MagneticButton href="#works">{s.backToWorks}</MagneticButton>
      </article>
    )
  }

  const media = getMedia(slug)
  const byId = new Map(media.items.map((m) => [m.id, m]))
  const metrics = confirmedMetrics(project)
  const accent = project.accent ?? 'var(--c-accent)'
  const Theme = themeIllustrations[slug]
  const arch = archSpecs[slug]
  const siblings: Project[] = project.tier === 'featured' ? featuredProjects : archiveProjects
  const at = siblings.findIndex((p) => p.slug === slug)
  const prev = siblings[(at - 1 + siblings.length) % siblings.length]
  const next = siblings[(at + 1) % siblings.length]
  const title = l(project.title)
  const usedInSteps = new Set(project.story?.approach.map((a) => a.mediaId).filter(Boolean))
  const galleryItems = media.items.filter((m) => m.kind !== 'logo' && !usedInSteps.has(m.id))
  let no = 0
  const nextNo = () => String(++no).padStart(2, '0')

  return (
    <article ref={scope} className="case" style={{ ['--case-accent' as string]: accent }}>
      <header className="case-head">
        <p className="font-hud text-hud case-kicker">
          // {s.caseStudy.toUpperCase()} · {String(at + 1).padStart(2, '0')} / {String(siblings.length).padStart(2, '0')}
        </p>
        <h2 className="text-display font-display case-title">{title}</h2>
        <p className="text-lead text-dim case-tagline">{l(project.tagline)}</p>
        <dl className="case-meta font-hud text-hud">
          <div>
            <dt>{s.role}</dt>
            <dd>{l(project.role)}</dd>
          </div>
          <div>
            <dt>{s.period}</dt>
            <dd>{formatPeriod(project.period, s.now)}</dd>
          </div>
          {project.teamSize !== undefined && (
            <div>
              <dt>{s.team}</dt>
              <dd>
                {project.teamSize} {s.people}
              </dd>
            </div>
          )}
          {project.audience && (
            <div className="case-meta__wide">
              <dt>{s.audience}</dt>
              <dd>{l(project.audience)}</dd>
            </div>
          )}
        </dl>
        <ul className="works-tags font-hud text-hud" aria-label="Tech stack">
          {project.stack.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>
      </header>

      {metrics.length > 0 && (
        <ul className="case-metrics js-reveal">
          {metrics.map((m) => (
            <li key={m.label.en}>
              <MetricValue metric={m} className="case-metrics__num font-display" />
              <span className="text-small text-dim">{l(m.label)}</span>
            </li>
          ))}
        </ul>
      )}

      {Theme ? (
        <Illustration>
          <Theme accent={accent} lang={language} label={`${title} ${s.themeAlt}`} />
        </Illustration>
      ) : (
        (project.tier === 'archive' || media.items.length === 0) && (
          <div className="case-figure case-figure--glyph js-reveal">
            <HudFrame />
            <Suspense fallback={<div className="case-figure__placeholder" />}>
              <BeltIllustration slug={project.slug} fallback={glyphKindOf(project)} accent={accent} lang={language} label={`${title} ${s.illustration}`} />
            </Suspense>
          </div>
        )
      )}

      <section className="case-section js-reveal">
        <SectionTitle no={nextNo()}>{s.scope}</SectionTitle>
        <ul className="case-list">
          {project.responsibilities.map((r) => (
            <li key={r.en}>{l(r)}</li>
          ))}
        </ul>
      </section>

      {project.story ? (
        <>
          <section className="case-section js-reveal">
            <SectionTitle no={nextNo()}>{s.problem}</SectionTitle>
            <p className="case-prose text-lead">{l(project.story.problem)}</p>
          </section>

          <section className="case-section">
            <div className="js-reveal">
              <SectionTitle no={nextNo()}>{s.approach}</SectionTitle>
            </div>
            <ol className="case-steps">
              {project.story.approach.map((step, i) => {
                const item = step.mediaId ? byId.get(step.mediaId) : undefined
                return (
                  <li key={step.title.en} className={`case-step js-reveal${item ? '' : ' case-step--text'}`}>
                    <div className="case-step__text">
                      <p className="font-hud text-hud case-step__no">
                        {s.step.toUpperCase()} {String(i + 1).padStart(2, '0')}
                      </p>
                      <h4 className="text-title font-display">{l(step.title)}</h4>
                      <p className="case-prose">{l(step.body)}</p>
                    </div>
                    {item && (
                      <TiltCard max={3} className="case-step__media">
                        <MediaFigure item={item} title={title} />
                      </TiltCard>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>

          {project.story.architecture && (
            <section className="case-section">
              <div className="js-reveal">
                <SectionTitle no={nextNo()}>{s.architecture}</SectionTitle>
                <p className="case-prose">{l(project.story.architecture)}</p>
              </div>
              {arch && (
                <Illustration>
                  <ArchDiagram spec={arch} accent={accent} lang={language} label={`${title} ${s.archAlt}`} />
                </Illustration>
              )}
            </section>
          )}

          <section className="case-section js-reveal">
            <SectionTitle no={nextNo()}>{s.outcome}</SectionTitle>
            <ul className="case-outcome">
              {project.story.outcome.map((o) => (
                <li key={o.en}>{l(o)}</li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section className="case-section js-reveal">
          <SectionTitle no={nextNo()}>{s.highlights}</SectionTitle>
          <ul className="case-outcome">
            {project.highlights.map((h) => (
              <li key={h.en}>{l(h)}</li>
            ))}
          </ul>
        </section>
      )}

      {galleryItems.length > 0 && (
        <section className="case-section js-reveal">
          <SectionTitle no={nextNo()}>{s.gallery}</SectionTitle>
          <Gallery items={galleryItems} title={title} s={s} />
          <p className="font-hud text-hud text-faint">// {s.demo}</p>
        </section>
      )}

      {project.links.length > 0 && (
        <section className="case-section js-reveal">
          <SectionTitle no={nextNo()}>{s.links}</SectionTitle>
          <div className="sector-actions">
            {project.links.map((link) => (
              <MagneticButton key={link.href} href={link.href} variant="ghost" target="_blank" rel="noreferrer">
                {l(link.label)} ↗
              </MagneticButton>
            ))}
          </div>
        </section>
      )}

      {siblings.length > 1 && (
        <nav className="case-nav js-reveal" aria-label={s.caseStudy}>
          <a className="case-nav__link" href={`#works/${prev.slug}`}>
            <span className="font-hud text-hud">← {s.prev}</span>
            <span className="text-title font-display">{l(prev.title)}</span>
          </a>
          <a className="case-nav__link case-nav__link--next" href={`#works/${next.slug}`}>
            <span className="font-hud text-hud">{s.next} →</span>
            <span className="text-title font-display">{l(next.title)}</span>
          </a>
        </nav>
      )}
    </article>
  )
}
