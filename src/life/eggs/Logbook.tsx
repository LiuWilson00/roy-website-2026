/**
 * 收集冊「航行日誌 LOGBOOK」（MW-23，LIFE.md §5.2）：機庫面板的一個分頁，第一次打開才載。
 * 三段：彩蛋 14 格（找到的講白、沒找到的只給模糊提示）、居民圖鑑 19 格（沒遇過的是剪影）、進度＋重新開始。
 * 每一格都是可聚焦的（按鈕或 tabindex），有 aria-label——讀屏使用者也從這裡知道「這個宇宙住了誰」。
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { isTouch } from '../../engine'
import { getSector } from '../../content'
import { useLanguage, useLocalize } from '../../i18n'
import { CountUp } from '../../ui/CountUp'
import { EGGS, RESIDENTS, life, lifeStore } from '..'
import type { HangarTab } from '../hangar/reducer'
import type { Tier, UnlockId } from '../types'
import { unlockName } from './names'
import { eggFx } from './fx'
import { E } from './strings'

const tabOf = (id: UnlockId): HangarTab => (id.startsWith('paint:') ? 'paint' : id.startsWith('trail:') ? 'glow' : 'parts')

export default function Logbook({ tier, onJump }: { tier: Tier; onJump: (tab: HangarTab) => void }) {
  const l = useLocalize()
  const { language } = useLanguage()
  const state = useSyncExternalStore(lifeStore.subscribe, lifeStore.get)
  const { eggs, met } = state.progress
  const found = EGGS.filter((e) => eggs[e.id]).length
  const metCount = RESIDENTS.filter((r) => met[r.kind]).length
  const total = EGGS.length + RESIDENTS.length
  const [confirm, setConfirm] = useState(false)
  const root = useRef<HTMLDivElement | null>(null)
  const touch = isTouch()
  const flat = tier === 'static'
  const date = new Intl.DateTimeFormat(language === 'zh' ? 'zh-TW' : 'en', { year: 'numeric', month: 'short', day: 'numeric' })

  useEffect(() => {
    life.emit({ type: 'logbook:open' })
    // 從通知點進來：捲到那一格並聚焦
    const focus = eggFx.focusEgg
    eggFx.focusEgg = null
    if (focus) root.current?.querySelector<HTMLElement>(`[data-egg="${focus}"]`)?.focus({ preventScroll: false })
  }, [])

  useEffect(() => {
    if (!confirm) return
    const id = window.setTimeout(() => setConfirm(false), 3000)
    return () => window.clearTimeout(id)
  }, [confirm])

  return (
    <div ref={root} className="logbook">
      <header className="logbook__head">
        <p className="logbook__count font-hud">
          {l(E.logbook)} · <CountUp value={found} /> / {EGGS.length}
        </p>
        {found === EGGS.length && (
          <span className="logbook__stamp font-hud" aria-label={l(E.allEggsReward)}>
            {l(E.allFound)}
          </span>
        )}
      </header>

      <h3 className="hangar__row-title font-hud">
        {l(E.eggsTitle)} {found}/{EGGS.length}
      </h3>
      <ul className="logbook__eggs">
        {EGGS.map((egg) => {
          const at = eggs[egg.id]
          if (at) {
            const unlock = egg.unlocks[0]
            return (
              <li key={egg.id} className="logbook__egg is-found" data-egg={egg.id} tabIndex={0} aria-label={`${l(egg.name)}：${l(egg.found)}`}>
                <p className="logbook__egg-name">{l(egg.name)}</p>
                <p className="logbook__egg-text">{l(egg.found)}</p>
                <p className="logbook__egg-meta font-hud">
                  {l(E.foundOn)}
                  {date.format(at)}
                </p>
                {unlock ? (
                  <button type="button" className="logbook__jump font-hud" onClick={() => onJump(tabOf(unlock))} aria-label={l(E.jump(l(unlockName(unlock))))}>
                    {l(E.unlock)}
                    {l(unlockName(unlock))} →
                  </button>
                ) : (
                  <p className="logbook__egg-meta font-hud">{l(E.achievement)}</p>
                )}
              </li>
            )
          }
          // 觸控裝置：桌機的觸發方式做不到的（konami、console…），改給 catalog 的觸控版說明
          const hint = touch && egg.touch ? `${l(E.touchHint)}${l(egg.touch)}` : l(egg.hint)
          const needsMotion = flat && !egg.worksInStatic
          return (
            <li
              key={egg.id}
              className="logbook__egg"
              data-egg={egg.id}
              tabIndex={0}
              aria-label={`${l(E.unknown)}：${hint}${needsMotion ? `（${l(E.needsMotion)}）` : ''}`}
            >
              <p className="logbook__egg-name" aria-hidden="true">
                {l(E.unknown)}
              </p>
              <p className="logbook__egg-text" aria-hidden="true">
                {hint}
              </p>
              {needsMotion && (
                <p className="logbook__egg-meta font-hud" aria-hidden="true">
                  {l(E.needsMotion)}
                </p>
              )}
            </li>
          )
        })}
      </ul>

      <h3 className="hangar__row-title font-hud">
        {l(E.dexTitle)} {metCount}/{RESIDENTS.length}
      </h3>
      <ul className="logbook__dex">
        {RESIDENTS.map((r) => {
          const known = Boolean(met[r.kind])
          const where = l(getSector(r.sectors[0]).name)
          const label = known ? `${l(r.name)}：${l(r.blurb)}` : `${l(E.notMet)}，${l(E.near(where))}`
          return (
            <li key={r.kind} className={`logbook__mon${known ? ' is-met' : ''}`} data-kind={r.kind} tabIndex={0} aria-label={label}>
              <img src={r.card} alt="" width="72" height="72" loading="lazy" decoding="async" />
              <span aria-hidden="true">
                <b>{known ? l(r.name) : l(E.unknown)}</b>
                <small>{known ? l(r.blurb) : l(E.near(where))}</small>
              </span>
            </li>
          )
        })}
      </ul>

      <footer className="logbook__foot">
        <div className="logbook__bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={found + metCount} aria-label={l(E.progress(found + metCount, total))}>
          <i style={{ width: `${((found + metCount) / total) * 100}%` }} />
        </div>
        <button
          type="button"
          className="hud-btn"
          data-action="logbook-reset"
          onClick={() => {
            if (!confirm) return setConfirm(true)
            lifeStore.resetProgress()
            setConfirm(false)
          }}
        >
          {l(confirm ? E.resetConfirm : E.reset)}
        </button>
      </footer>
    </div>
  )
}
