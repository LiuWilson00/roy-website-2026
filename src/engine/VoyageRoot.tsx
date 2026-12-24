/**
 * 區域框架的殼：把註冊的區域排成 <main> 裡的 7 個 <section>，接上捲動、深連結、鍵盤、3D 場景。
 * App 只需要 `<Voyage sectors={sectors} />`。
 */
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react'
import type { SectorId } from '../content/schema'
import { SECTORS, bodyPoster, site } from '../content'
import { guide } from './guide'
import { hashRoute, mountHashRoute } from './hashRoute'
import { SectorContext, sectorTitleId } from './hooks'
import { MOBILE_SCROLL_SCALE, planHeights } from './layout'
import { isTouch, useTier } from './tier'
import { mountVoyage, voyage } from './voyage'

export interface SectorModule {
  id: SectorId
  /** DOM 內容。引擎把它包在 <section id={id}> 的 sticky 舞台（100svh）裡 */
  Dom: ComponentType
  /**
   * 這一區專屬的 3D 佈景（選用）；static tier 不會掛。
   * 必須是 `lazy(() => import('./Scene'))`：直接 import 會把 three 拉進首屏。
   */
  Scene?: ComponentType
}

const Scene = lazy(() => import('./scene'))
const DebugPanel = lazy(() => import('./DebugPanel'))

const MOBILE_QUERY = '(max-width: 899px)'

function useMedia(query: string): boolean {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

const isTyping = (el: EventTarget | null): boolean =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
const isInteractive = (el: EventTarget | null): boolean =>
  el instanceof HTMLElement && el.closest('a, button, [role="button"], summary, [tabindex]:not([tabindex="-1"])') !== null

/** 鍵盤導覽（DESIGN.md §4.7） */
function onKeyDown(e: KeyboardEvent) {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
  const { state } = voyage
  if (state.locked) return // case study 開著：交給覆蓋層
  if (/^[1-7]$/.test(e.key)) {
    const sector = SECTORS[Number(e.key) - 1]
    if (sector) voyage.goTo(sector.id)
    return
  }
  if (e.key === 'Enter' && !isInteractive(e.target)) {
    const slug = voyage.stationSlug()
    if (slug) hashRoute.openCase(slug)
    return
  }
  if (state.flat) return // static tier 用原生捲動
  const next = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey && !isInteractive(e.target))
  const prev = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && !isInteractive(e.target))
  if (next || prev) {
    e.preventDefault()
    if (next) voyage.next()
    else voyage.prev()
  } else if (e.key === 'Home') {
    e.preventDefault()
    voyage.goTo(SECTORS[0].id)
  } else if (e.key === 'End') {
    e.preventDefault()
    voyage.goTo(SECTORS[SECTORS.length - 1].id)
  }
}

/**
 * Tab（或螢幕閱讀器）把焦點移到不在場的站裡：航程跳過去（MW-10）。
 * 不在場的內容只是透明（hooks.ts 的 ABSENT），焦點進得去；作品星球的卡片有 data-station＝BodyId，
 * 其他區域用 <section data-sector>。等瀏覽器自己把焦點捲進畫面之後（下一幀）再跳，免得兩邊搶。
 */
function onFocusIn(e: FocusEvent) {
  const el = e.target
  if (!(el instanceof HTMLElement)) return
  const { state } = voyage
  if (state.flat || state.locked) return
  const host = el.closest<HTMLElement>('[data-station], [data-sector]')
  const key = host?.dataset.station ?? host?.dataset.sector
  if (!key || state.station?.key === key) return
  requestAnimationFrame(() => {
    if (document.activeElement === el && voyage.state.station?.key !== key) voyage.goTo(key)
  })
}

export function Voyage({ sectors }: { sectors: readonly SectorModule[] }) {
  const tier = useTier()
  const flat = tier === 'static'
  const mobile = useMedia(MOBILE_QUERY)
  const main = useRef<HTMLElement | null>(null)
  const [sceneOn, setSceneOn] = useState(false)
  const debug = useRef(new URLSearchParams(window.location.search).get('debug') === '1').current
  const heights = planHeights(mobile ? MOBILE_SCROLL_SCALE : 1)

  useEffect(() => {
    if (!main.current) return
    return mountVoyage(main.current, flat)
  }, [flat])

  useEffect(() => {
    const el = main.current
    if (!el) return
    el.addEventListener('focusin', onFocusIn)
    return () => el.removeEventListener('focusin', onFocusIn)
  }, [])

  useEffect(() => {
    const offHash = mountHashRoute()
    window.addEventListener('keydown', onKeyDown)
    // IRIS 每到一區說一句（每區一次）
    const said = new Set<string>()
    const offStation = voyage.onStation((s) => {
      const st = s.station
      if (!st || said.has(st.sectorId)) return
      const line = site.sectors[st.sectorId]?.guideLine
      if (!line) return
      said.add(st.sectorId)
      guide.say(line)
    })
    // 3D 不擋首屏：桌機幾乎馬上載；觸控裝置（CPU 慢）等 Hero 的字進場完再載，免得搶主執行緒
    const idle = window.setTimeout(() => setSceneOn(true), isTouch() ? 900 : 120)
    return () => {
      offHash()
      offStation()
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(idle)
    }
  }, [])

  return (
    <>
      <div className="voyage-backdrop" aria-hidden="true" />
      {!flat && sceneOn && (
        <div className="voyage-canvas" aria-hidden="true">
          <Suspense fallback={null}>
            <Scene sectors={sectors} />
          </Suspense>
        </div>
      )}
      <main id="content" ref={main} className="voyage-main" tabIndex={-1}>
        {SECTORS.map((def, i) => {
          const mod = sectors.find((m) => m.id === def.id)
          return (
            <section
              key={def.id}
              id={def.id}
              data-sector={def.id}
              className="sector"
              aria-labelledby={sectorTitleId(def.id)}
              // --c-accent 每區自己帶：換站時 <html> 上的主題色會變，沒有這個整頁幾千個元素都要重算樣式（MW-31）
              style={{ '--sector-vh': heights[i], '--sector-accent': def.accent, '--c-accent': def.accent } as CSSProperties}
            >
              {flat && def.id !== 'works' && def.bodies[0] && (
                // static tier：這一區的天體海報圖當插圖（MW-4 還沒產就不顯示）
                <img
                  className="sector-poster"
                  src={bodyPoster(def.bodies[0])}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.hidden = true
                  }}
                />
              )}
              <div className="sector-stage">
                <SectorContext.Provider value={def.id}>
                  {/* 首屏以外的區域是 lazy chunk（src/sectors/index.ts） */}
                  <Suspense fallback={null}>{mod ? <mod.Dom /> : null}</Suspense>
                </SectorContext.Provider>
              </div>
            </section>
          )
        })}
      </main>
      {debug && (
        <Suspense fallback={null}>
          <DebugPanel />
        </Suspense>
      )}
    </>
  )
}
