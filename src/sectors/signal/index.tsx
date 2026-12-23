/**
 * 06 signal｜訊號站（Contact）— DESIGN.md §4.2。
 * 一句邀請、聯絡方式（Email 一鍵複製、GitHub、LinkedIn、Cake）、履歷 PDF（中／英）、回到起點；
 * 頁尾資訊放在這一區最下面。Email 複製成功時 3D 的天線發一道脈衝（Scene.tsx）、IRIS 說一句。
 */
import { lazy, useEffect, useRef, useState } from 'react'
import { contact, getSector, site } from '../../content'
import { BODY_ANCHORS, guide, sectorTitleId, useEnterTimeline, type SectorModule } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { ClickSpark, GlassPanel, MagneticButton } from '../../ui'
import { pulseCount } from './store'
import { strings } from './strings'
import './signal.css'

const def = getSector('signal')
const SIDE = BODY_ANCHORS['signal-station'].side === 1 ? 'left' : 'right'
const email = contact.find((c) => c.id === 'email')
const links = contact.filter((c) => c.id !== 'email' && c.id !== 'resume')
const YEAR = new Date().getFullYear()

type CopyState = 'idle' | 'copied' | 'failed'

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  const scope = useRef<HTMLDivElement | null>(null)
  const [copy, setCopy] = useState<CopyState>('idle')
  const timer = useRef(0)

  useEnterTimeline(
    scope,
    ({ frame, text, visual }) => {
      frame('.js-frame')
      text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
      visual('.js-card')
    },
    { deps: [language] },
  )

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onCopy = async () => {
    if (!email) return
    let ok = false
    try {
      await navigator.clipboard.writeText(email.display)
      ok = true
    } catch {
      /* 沒有權限或不是安全來源：畫面上的 Email 還是可以手動選取 */
    }
    setCopy(ok ? 'copied' : 'failed')
    if (ok) {
      pulseCount.set(pulseCount.value + 1)
      guide.say(s.guideCopied)
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopy('idle'), 2600)
  }

  return (
    <div ref={scope} className={`sector-layout sector-layout--${SIDE} signal`}>
      <GlassPanel label={`// SECTOR ${def.code} · ${def.name.en}`} code={`${def.code}-A`} className="signal__panel">
        <h2 key={language} id={sectorTitleId('signal')} className="js-title sector-title signal__title font-display">
          {l(site.contact.headline)}
        </h2>
        <p className="signal__lead js-body text-lead">{l(site.sectors.signal.lead)}</p>
        <p className="signal__note js-body text-dim">{l(site.contact.note)}</p>

        <div className="signal__channels js-card" role="group" aria-label={s.channels}>
          {email && (
            <div className="signal__email" data-state={copy}>
              <span className="signal__email-label font-hud">{l(email.label)}</span>
              <a className="signal__email-address" href={email.href}>
                {email.display}
              </a>
              <ClickSpark>
                <button type="button" className="signal__copy font-hud" onClick={onCopy} aria-label={s.copyLabel}>
                  {copy === 'copied' && (
                    <svg className="ui-check" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M1.5 6.5 L4.5 9.5 L10.5 2.5" pathLength={1} />
                    </svg>
                  )}
                  {copy === 'copied' ? s.copied : s.copy}
                </button>
              </ClickSpark>
              <span className="ui-sr-only" role="status">
                {copy === 'copied' ? s.copied : copy === 'failed' ? s.copyFailed : ''}
              </span>
              {copy === 'failed' && <span className="signal__failed font-hud">{s.copyFailed}</span>}
            </div>
          )}
          <ul className="signal__links">
            {links.map((c) => (
              <li key={c.id}>
                <a className="signal__link" href={c.href} target="_blank" rel="noreferrer noopener">
                  <span className="font-hud">{l(c.label)}</span>
                  <span className="signal__link-name">{c.display}</span>
                  <span aria-hidden="true">↗</span>
                  <span className="ui-sr-only">{s.opensNew}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="signal__actions js-card">
          <span className="signal__actions-label font-hud">{s.resume}</span>
          <div className="sector-actions">
            {/* 目前語言的那份排前面、用主要按鈕 */}
            {(language === 'zh' ? (['zh', 'en'] as const) : (['en', 'zh'] as const)).map((lang, i) => (
              <MagneticButton key={lang} variant={i === 0 ? 'primary' : 'ghost'} href={`/resume/resume-${lang}.pdf`} download>
                {/* 各用自己的語言寫，標上 lang 讓讀屏用對的語音唸 */}
                <span lang={lang === 'zh' ? 'zh-Hant' : 'en'}>{lang === 'zh' ? s.resumeZh : s.resumeEn}</span> ↓
              </MagneticButton>
            ))}
            <MagneticButton variant="ghost" href="#launch">
              {s.back} ↑
            </MagneticButton>
          </div>
        </div>

        <footer className="signal__footer js-card font-hud">
          <span>© {YEAR} Roy Liu · ROY.DEV</span>
          <span>{s.footer}</span>
        </footer>
      </GlassPanel>
    </div>
  )
}

const sector: SectorModule = { id: 'signal', Dom, Scene: lazy(() => import('./Scene')) }
export default sector
