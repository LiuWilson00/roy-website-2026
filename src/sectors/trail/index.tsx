/**
 * 02 trail｜航跡（Experience 時間軸）— DESIGN.md §4.2。
 * 「航行日誌」面板：內容跟著相機經過的航標切換（每段經歷一顆，新的在前、長期合作排第一）；
 * 旁邊一條年份刻度尺標示現在位置，也可以直接點。static tier：攤開成垂直時間軸清單。
 *
 * 手機直式（MW-13）：面板是底部抽屜，上半部留給 3D——相機俯視、沿航跡往前飛（engine/galaxy.ts 的 trailPose），
 * 每顆航標旁邊有一個年份標籤（.trail__labels，位置由 Scene 每幀投影後直接寫 DOM）。
 */
import { lazy, useEffect, useRef } from 'react'
import { experience, getSector, site, type ExperienceEntry } from '../../content'
import { BEACONS, BODY_ANCHORS, guide, sectorTitleId, useEnterTimeline, useStationPresent, useTier, type SectorModule } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { GlassPanel, ScrambleText, useMoreHint } from '../../ui'
import { useManualOverride, usePinStep } from './kit'
import { activeBeacon } from './store'
import { strings } from './strings'
import './trail.css'

const def = getSector('trail')
// 面板放在航標的另一側（ENGINE.md §3）
const SIDE = BODY_ANCHORS.beacon.side === 1 ? 'left' : 'right'
const pad = (n: number) => String(n).padStart(2, '0')
const ym = (s: string) => s.replace('-', '.')

type Strings = (typeof strings)['zh']

const periodText = (e: ExperienceEntry, s: Strings): string =>
  e.period === 'long-term' ? s.longTerm : `${ym(e.period.start)} — ${e.period.end === 'present' ? s.present : ym(e.period.end)}`

/** 刻度尺上的短標：年份 */
const tickText = (e: ExperienceEntry): string => (e.period === 'long-term' ? '∞' : e.period.start.slice(0, 4))

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  const flat = useTier() === 'static'
  const present = useStationPresent('trail')
  const scope = useRef<HTMLDivElement | null>(null)
  const total = experience.length
  const ruler = useRef<HTMLDivElement | null>(null)
  const entries = useRef<HTMLOListElement | null>(null)
  useMoreHint(entries)

  const step = usePinStep('trail', total, 'round')
  const [manual, setManual] = useManualOverride(step)
  const current = manual ?? step

  useEnterTimeline(
    scope,
    ({ frame, text, visual }) => {
      frame('.js-frame')
      text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
      visual('.js-card')
    },
    { deps: [language] },
  )

  // 告訴 3D 現在是哪顆航標；IRIS 轉頭看它
  useEffect(() => {
    activeBeacon.set(present ? current : -1)
    if (present) guide.focus(BEACONS[Math.min(current, BEACONS.length - 1)])
    else guide.focus(null)
    return () => {
      activeBeacon.set(-1)
      guide.focus(null)
    }
  }, [present, current])

  // 窄螢幕的刻度尺可以橫向捲：把目前那格捲到中間（只動刻度尺自己的 scrollLeft，不碰頁面捲動）
  useEffect(() => {
    const el = ruler.current
    const tick = el?.children[current] as HTMLElement | undefined
    if (!el || !tick || el.scrollWidth <= el.clientWidth) return
    el.scrollLeft = tick.offsetLeft - (el.clientWidth - tick.offsetWidth) / 2
  }, [current])

  return (
    <div ref={scope} className={`sector-layout sector-layout--${SIDE} trail`}>
      {/* 手機直式：航標旁的年份標籤（裝飾；同樣的資訊在刻度尺與面板裡） */}
      {!flat && (
        <div className="trail__labels font-hud" aria-hidden="true" data-present={present || undefined}>
          {experience.map((e, i) => (
            <span key={e.id} className="trail__label" data-active={current === i || undefined} data-passed={i < current || undefined}>
              <b>{pad(i + 1)}</b>
              {tickText(e)}
            </span>
          ))}
        </div>
      )}
      <GlassPanel label={`// SECTOR ${def.code} · ${def.name.en}`} code={`${def.code}-A`} className="trail__panel">
        <header className="trail__head">
          <h2 key={language} id={sectorTitleId('trail')} className="js-title sector-title trail__title font-display">
            {l(site.sectors.trail.title)}
          </h2>
          {!flat && (
            <p className="trail__counter js-body font-hud">
              <ScrambleText text={`${s.log} ${pad(current + 1)} / ${pad(total)}`} />
            </p>
          )}
        </header>
        <p className="trail__lead js-body text-dim">{l(site.sectors.trail.lead)}</p>

        <div className="trail__body js-card">
          {/* 年份刻度尺 */}
          {!flat && (
            <div ref={ruler} className="trail__ruler" role="group" aria-label={s.ruler}>
              {experience.map((e, i) => (
                <button
                  key={e.id}
                  type="button"
                  className="trail__tick font-hud"
                  aria-pressed={current === i}
                  aria-label={`${l(e.company)} · ${periodText(e, s)}`}
                  data-long={e.period === 'long-term' || undefined}
                  data-passed={i < current || undefined}
                  onClick={() => setManual(i)}
                >
                  <i aria-hidden="true" />
                  <span aria-hidden="true">{tickText(e)}</span>
                </button>
              ))}
            </div>
          )}

          <ol ref={entries} className="trail__entries">
            {experience.map((e, i) => (
              <li key={e.id} className="trail__entry" data-active={current === i || undefined} data-long={e.period === 'long-term' || undefined}>
                <p className="trail__period font-hud">{periodText(e, s)}</p>
                <h3 className="trail__company font-display">{l(e.company)}</h3>
                <p className="trail__role">{l(e.title)}</p>
                <ul className="trail__duties" aria-label={s.scope}>
                  {e.responsibilities.map((r) => (
                    <li key={r.en}>{l(r)}</li>
                  ))}
                </ul>
                <ul className="trail__tags font-hud" aria-label={s.stack}>
                  {e.stack.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </GlassPanel>
    </div>
  )
}

const sector: SectorModule = { id: 'trail', Dom, Scene: lazy(() => import('./Scene')) }
export default sector
