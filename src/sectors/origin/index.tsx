/**
 * 01 origin｜母星（About＋Core values）— DESIGN.md §4.2。
 * 釘住的那段捲動切成幾頁：About → 怎麼工作 → 五個核心價值（一顆衛星一個）。
 * 桌機：捲動換頁、也可以點分頁／點衛星；手機：核心價值是水平輪播（scroll-snap）。
 * static tier：全部攤開成一般的直向內容。
 */
import { lazy, useEffect, useRef } from 'react'
import { coreValues, getSector, site } from '../../content'
import { guide, sectorTitleId, useEnterTimeline, useStationPresent, useTier, type SectorModule } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { GlassPanel, useSlidingLine } from '../../ui'
import { useIsMobile, useManualOverride, usePinStep } from '../trail/kit'
import { activeValue, moonRequest } from './store'
import { strings } from './strings'
import './origin.css'

const def = getSector('origin')
/** About 佔幾頁（之後每個核心價值一頁） */
const ABOUT_PAGES = 2

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  const flat = useTier() === 'static'
  const mobile = useIsMobile()
  const present = useStationPresent('origin')
  const scope = useRef<HTMLDivElement | null>(null)
  const rail = useRef<HTMLDivElement | null>(null)
  /** 程式捲動輪播的期間，不把中途經過的卡片當成使用者選的 */
  const railLock = useRef(0)

  // 桌機：每個核心價值各佔一格捲動；手機：核心價值只佔一格，左右滑
  const steps = ABOUT_PAGES + (mobile ? 1 : coreValues.length)
  const step = usePinStep('origin', steps)
  const [manual, setManual] = useManualOverride(step)
  // page：0 About、1 怎麼工作、2 核心價值；value：第幾個價值
  const scrollPage = Math.min(step, ABOUT_PAGES)
  const scrollValue = Math.max(0, step - ABOUT_PAGES)
  const page = manual === null ? scrollPage : manual < 0 ? manual + ABOUT_PAGES : ABOUT_PAGES
  const value = manual !== null && manual >= 0 ? manual : scrollValue
  // manual 的編碼：−2／−1＝About 兩頁，0…n−1＝第幾個核心價值
  const goPage = (p: number) => setManual(p < ABOUT_PAGES ? p - ABOUT_PAGES : value)

  useEnterTimeline(
    scope,
    ({ frame, text, visual }) => {
      frame('.js-frame')
      text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
      visual('.js-card')
    },
    { deps: [language] },
  )

  // 告訴 3D：現在是哪顆衛星
  useEffect(() => {
    activeValue.set(present && page === ABOUT_PAGES ? value : -1)
    return () => activeValue.set(-1)
  }, [present, page, value])

  // 3D 那邊點了衛星
  useEffect(() => moonRequest.subscribe((r) => r && setManual(r.index)))

  // 離開這一區時把 IRIS 的視線還回去
  useEffect(() => {
    if (!present) guide.focus(null)
  }, [present])

  // 手機輪播：選到的那張捲進畫面
  useEffect(() => {
    const el = rail.current
    if (!el || !mobile || flat) return
    const card = el.children[value] as HTMLElement | undefined
    railLock.current = performance.now() + 700
    const first = el.children[0] as HTMLElement | undefined
    if (card && first) el.scrollTo({ left: card.offsetLeft - first.offsetLeft, behavior: 'smooth' })
  }, [value, mobile, flat])

  // 手機輪播：手滑到哪張就選哪張
  const onRailScroll = () => {
    const el = rail.current
    if (!el || !mobile || performance.now() < railLock.current) return
    const w = (el.children[0] as HTMLElement | undefined)?.offsetWidth ?? 1
    const i = Math.min(coreValues.length - 1, Math.max(0, Math.round(el.scrollLeft / w)))
    if (i !== value) setManual(i)
  }

  const tabs = [s.about, s.how, s.values]
  const tabBar = useRef<HTMLDivElement | null>(null)
  useSlidingLine(tabBar, page, [language, flat])
  const [first, ...rest] = site.about.paragraphs

  return (
    <div ref={scope} className="sector-layout sector-layout--left origin">
      <GlassPanel label={`// SECTOR ${def.code} · ${def.name.en}`} code={`${def.code}-A`} className="origin__panel">
        <h2 key={language} id={sectorTitleId('origin')} className="js-title sector-title origin__title font-display">
          {l(site.sectors.origin.title)}
        </h2>

        {!flat && (
          <div ref={tabBar} className="origin__tabs js-body" role="group" aria-label={s.pages}>
            {tabs.map((label, i) => (
              <button key={label} type="button" className="origin__tab font-hud" aria-pressed={page === i} onClick={() => goPage(i)}>
                <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span> {label}
              </button>
            ))}
            <i className="ui-tabline" aria-hidden="true" />
          </div>
        )}

        <div className="origin__pages js-card" data-page={page}>
          {/* 第 1 頁：About＋快速事實 */}
          <section className="origin__page" data-active={page === 0 || undefined} aria-label={s.about}>
            <p className="text-lead text-dim">{l(site.sectors.origin.lead)}</p>
            {first && <p>{l(first)}</p>}
            <dl className="origin__facts">
              {site.about.facts.map((f) => (
                <div key={f.label.en} className="origin__fact">
                  <dt className="font-hud">{l(f.label)}</dt>
                  <dd>{l(f.value)}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* 第 2 頁：怎麼工作 */}
          <section className="origin__page" data-active={page === 1 || undefined} aria-label={s.how}>
            {rest.map((p) => (
              <p key={p.en}>{l(p)}</p>
            ))}
          </section>

          {/* 第 3 頁：核心價值 */}
          <section
            className="origin__page origin__page--values"
            data-active={page === 2 || undefined}
            aria-label={s.values}
            // Tab 進到這頁的月亮按鈕時切過來（沒輪到的頁只是透明，焦點進得去；MW-10）
            onFocus={() => page !== 2 && goPage(2)}
          >
            <p className="origin__hint font-hud">{s.valuesHint}</p>
            {!flat && (
              <div className="origin__moons" role="group" aria-label={s.values}>
                {coreValues.map((v, i) => (
                  <button
                    key={v.id}
                    type="button"
                    className="origin__moon font-hud"
                    aria-pressed={value === i}
                    aria-label={l(v.title)}
                    onClick={() => setManual(i)}
                  >
                    {v.glyph}
                  </button>
                ))}
              </div>
            )}
            <div ref={rail} className="origin__values" onScroll={onRailScroll}>
              {coreValues.map((v, i) => (
                <article key={v.id} className="origin__value" data-active={value === i || undefined}>
                  <header>
                    <span className="origin__glyph font-hud" aria-hidden="true">
                      {v.glyph}
                    </span>
                    <div>
                      <h3 className="origin__value-title font-display">{l(v.title)}</h3>
                      <p className="origin__value-sub font-hud">{l(v.subtitle)}</p>
                    </div>
                    <span className="origin__count font-hud" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')} / {String(coreValues.length).padStart(2, '0')}
                    </span>
                  </header>
                  <p>{l(v.body)}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </GlassPanel>
    </div>
  )
}

const sector: SectorModule = { id: 'origin', Dom, Scene: lazy(() => import('./Scene')) }
export default sector
