/**
 * 單頁履歷式首頁。內容全部來自 src/content（resume.json 轉出來的 experience／skills／profile／contact，
 * 作品摘要 catalog）；這裡只排版，不放文案。版面字（標題、按鈕）在下面的 UI 表。
 */
import { contact, experience, profile, skills, type ExperienceEntry, type Period } from '../content'
import { archiveProjects, featuredProjects, getCover } from '../content/catalog'
import { useLanguage, useLocalize, type Language } from '../i18n'

const UI = {
  zh: {
    nav: { experience: '經歷', skills: '技能', work: '作品', contact: '聯絡' },
    present: '至今',
    pdf: '下載履歷 PDF',
    current: '現職',
    based: '所在地',
    years: '年資',
    yearsValue: (y: string) => `${y} 年`,
    experience: '工作經歷',
    skills: '專長',
    work: '作品',
    more: '其他專案',
    education: '學歷',
    contact: '聯絡我',
    contactNote: '可談全職職缺與專案合作。來信請附上目標、時程與現況，通常一兩天內回覆。',
    caseStudy: '看案例',
    voyage: '3D 互動版',
    voyageNote: '想看花一點的？這裡有 3D 深空航行版',
    langSwitch: 'EN',
    langLabel: 'Switch to English',
    yrs: '年',
  },
  en: {
    nav: { experience: 'Experience', skills: 'Skills', work: 'Work', contact: 'Contact' },
    present: 'Present',
    pdf: 'Download résumé (PDF)',
    current: 'Current',
    based: 'Based in',
    years: 'Experience',
    yearsValue: (y: string) => `${y} years`,
    experience: 'Experience',
    skills: 'Skills',
    work: 'Selected work',
    more: 'More projects',
    education: 'Education',
    contact: 'Get in touch',
    contactNote: 'Open to full-time roles and project work. Share your goal, timeline and current state — I usually reply within a day or two.',
    caseStudy: 'Case study',
    voyage: '3D version',
    voyageNote: 'Prefer something flashier? Take the 3D deep-space voyage',
    langSwitch: '中',
    langLabel: '切換為中文',
    yrs: 'yrs',
  },
} as const

const ym = (s: string) => s.replace('-', '/')
const periodText = (p: Period | 'long-term', lang: Language) =>
  p === 'long-term' ? '' : `${ym(p.start)} – ${p.end === 'present' ? UI[lang].present : ym(p.end)}`

const pdfHref = (lang: Language) => `/resume/resume-${lang}.pdf`

function Header() {
  const { language, toggleLanguage } = useLanguage()
  const ui = UI[language]
  return (
    <header className="hm-header">
      <div className="hm-wrap hm-header__row">
        <a className="hm-logo" href="#top" aria-label="ROY.DEV">
          ROY<span>.</span>DEV
        </a>
        <nav className="hm-nav" aria-label="Sections">
          <a href="#experience">{ui.nav.experience}</a>
          <a href="#skills">{ui.nav.skills}</a>
          <a href="#work">{ui.nav.work}</a>
          <a href="#contact">{ui.nav.contact}</a>
        </nav>
        <div className="hm-header__tools">
          <a className="hm-chip" href="/voyage.html">
            {ui.voyage} ↗
          </a>
          <button type="button" className="hm-chip hm-chip--btn" onClick={toggleLanguage} aria-label={ui.langLabel} lang={language === 'zh' ? 'en' : 'zh-Hant'}>
            {ui.langSwitch}
          </button>
        </div>
      </div>
    </header>
  )
}

function ContactLinks({ withPdf = true }: { withPdf?: boolean }) {
  const { language } = useLanguage()
  const l = useLocalize()
  const ui = UI[language]
  const links = contact.filter((c) => c.id !== 'resume')
  return (
    <div className="hm-actions">
      {withPdf && (
        <a className="hm-btn hm-btn--primary" href={pdfHref(language)} download>
          ↓ {ui.pdf}
        </a>
      )}
      {links.map((c) => (
        <a key={c.id} className="hm-btn" href={c.href} {...(c.id === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
          <span className="hm-btn__label">{l(c.label)}</span>
          {c.id === 'email' && <span className="hm-btn__value">{c.display}</span>}
        </a>
      ))}
    </div>
  )
}

function Hero() {
  const { language } = useLanguage()
  const l = useLocalize()
  const ui = UI[language]
  const now = experience[0]
  return (
    <section className="hm-hero" id="top">
      <div className="hm-wrap">
        <h1 className="hm-hero__name">
          {language === 'zh' ? profile.name.zh : profile.name.en}
          <span className="hm-hero__alt">{language === 'zh' ? `${profile.name.en} (${profile.nickname})` : `${profile.name.zh} · ${profile.nickname}`}</span>
        </h1>
        <p className="hm-hero__title">
          {l(profile.title)}
          {language === 'zh' && <span className="hm-hero__title-en"> · Senior Software Engineer</span>}
        </p>
        <p className="hm-hero__focus">{l(profile.focus)}</p>
        <p className="hm-hero__summary hm-hero__summary--long">{l(profile.summary)}</p>
        {/* 手機第一屏放不下整段：只放一句話，完整的在下面的經歷 */}
        <p className="hm-hero__summary hm-hero__summary--short">{l(profile.tagline)}</p>
        <ContactLinks />
        <dl className="hm-facts">
          <div>
            <dt>{ui.current}</dt>
            <dd>
              {l(now.title)} @ {l(now.company)}
            </dd>
          </div>
          <div>
            <dt>{ui.years}</dt>
            <dd>{ui.yearsValue(profile.years)}</dd>
          </div>
          <div>
            <dt>{ui.based}</dt>
            <dd>{l(profile.location)}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

function Job({ e }: { e: ExperienceEntry }) {
  const { language } = useLanguage()
  const l = useLocalize()
  return (
    <li className="hm-job">
      <div className="hm-job__head">
        <h3 className="hm-job__company">{l(e.company)}</h3>
        <span className="hm-job__period">{periodText(e.period, language)}</span>
      </div>
      <p className="hm-job__title">{l(e.title)}</p>
      <p className="hm-job__summary">{l(e.summary)}</p>
      <ul className="hm-job__bullets">
        {e.responsibilities.map((r) => (
          <li key={r.zh}>{l(r)}</li>
        ))}
      </ul>
      <ul className="hm-tags" aria-label="Tech stack">
        {e.stack.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </li>
  )
}

function Work() {
  const { language } = useLanguage()
  const l = useLocalize()
  const ui = UI[language]
  return (
    <section className="hm-section" id="work" aria-labelledby="work-title">
      <div className="hm-wrap">
        <h2 id="work-title" className="hm-h2">
          {ui.work}
        </h2>
        <ul className="hm-works">
          {featuredProjects.map((p) => {
            const cover = getCover(p.slug)
            const site = p.links.find((k) => k.kind === 'site')
            return (
              <li key={p.slug} className="hm-work">
                {cover && (
                  <div className={`hm-work__thumb hm-work__thumb--${cover.frame}`}>
                    <img src={cover.poster ?? cover.src} alt={l(cover.alt)} width={cover.width} height={cover.height} loading="lazy" decoding="async" />
                  </div>
                )}
                <div className="hm-work__body">
                  <h3 className="hm-work__title">{l(p.title)}</h3>
                  <p className="hm-work__tagline">{l(p.tagline)}</p>
                  <ul className="hm-tags">
                    {p.stack.slice(0, 5).map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                  <p className="hm-work__links">
                    <a href={`/voyage.html#works/${p.slug}`}>{ui.caseStudy} →</a>
                    {site && (
                      <a href={site.href} target="_blank" rel="noopener noreferrer">
                        {l(site.label)} ↗
                      </a>
                    )}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
        <h3 className="hm-h3">{ui.more}</h3>
        <ul className="hm-archive">
          {archiveProjects.map((p) => (
            <li key={p.slug}>
              <span className="hm-archive__name">{l(p.title)}</span>
              <span className="hm-archive__tagline">{l(p.tagline)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default function Home() {
  const { language } = useLanguage()
  const l = useLocalize()
  const ui = UI[language]
  return (
    <>
      <a className="hm-skip" href="#experience">
        Skip to content
      </a>
      <Header />
      <main>
        <Hero />

        <section className="hm-section" id="experience" aria-labelledby="exp-title">
          <div className="hm-wrap">
            <h2 id="exp-title" className="hm-h2">
              {ui.experience}
            </h2>
            <ol className="hm-jobs">
              {experience.map((e) => (
                <Job key={e.id} e={e} />
              ))}
            </ol>
          </div>
        </section>

        <section className="hm-section" id="skills" aria-labelledby="skills-title">
          <div className="hm-wrap">
            <h2 id="skills-title" className="hm-h2">
              {ui.skills}
            </h2>
            <div className="hm-skills">
              {skills.map((g) => (
                <article key={g.id} className="hm-skill">
                  <h3 className="hm-skill__name">
                    {l(g.name)} <span className="hm-skill__years">{g.years} {ui.yrs}</span>
                  </h3>
                  <ul className="hm-skill__rows">
                    {g.rows.map((row, i) => (
                      <li key={i}>{row.map((x) => l(x)).join(' · ')}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <h3 className="hm-h3">{ui.education}</h3>
            <ul className="hm-edu">
              {profile.education.map((e) => (
                <li key={e.school.zh}>
                  <strong>{l(e.school)}</strong> · {l(e.degree)} <span className="hm-job__period">{periodText(e.period, language)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Work />

        <section className="hm-section hm-contact" id="contact" aria-labelledby="contact-title">
          <div className="hm-wrap">
            <h2 id="contact-title" className="hm-h2">
              {ui.contact}
            </h2>
            <p className="hm-contact__note">{ui.contactNote}</p>
            <ContactLinks />
          </div>
        </section>
      </main>
      <footer className="hm-footer">
        <div className="hm-wrap hm-footer__row">
          <span>© {new Date().getFullYear()} {profile.name.en} · {profile.name.zh}</span>
          <a href="/voyage.html">{ui.voyageNote} ↗</a>
        </div>
      </footer>
    </>
  )
}
