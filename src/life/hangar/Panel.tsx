/**
 * 機庫面板（MW-22，LIFE.md §4.2）：第一次打開才載。對話框＝左邊（手機是上方）的預覽區＋右邊（下方）的玻璃面板。
 * 有 3D 時預覽就是主畫面的 IRIS（引擎照 `guide.state.hangar` 擺姿勢），預覽區只負責拖曳旋轉與轉盤的線框；
 * static tier 沒有 3D，預覽是 Schematic 線稿。選了就生效、就存檔（lifeStore）。
 *
 * MW-23：收集冊分頁（'logbook'）的內容是 src/life/eggs/Logbook.tsx，切到那個分頁才載。
 */
import { lazy, Suspense, useEffect, useId, useMemo, useReducer, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { gsap, guide, isReduced, motion } from '../../engine'
import { useLocalize } from '../../i18n'
import { HudFrame } from '../../ui/HudFrame'
import { DEFAULT_APPEARANCE, EGGS, GLOWS, NAME_MAX, PAINTS, PARTS, PART_SLOTS, life, lifeStore, sanitizeName } from '..'
import type { Localized, PartSlot, Tier, UnlockId } from '../types'
import { SLOT_YAW, nearestRest } from './look'
import { initialPanel, nextIndex, panelReducer, type HangarTab } from './reducer'
import { Schematic } from './Schematic'
import { S } from './strings'

const TABS: readonly HangarTab[] = ['paint', 'parts', 'glow', 'logbook']
const Logbook = lazy(() => import('../eggs/Logbook'))
const SEEN_KEY = 'life-hangar-seen'
const DEFAULT_IDS = new Set<string>([
  ...PAINTS.filter((p) => !p.unlockedBy).map((p) => `paint:${p.id}`),
  ...GLOWS.filter((g) => !g.unlockedBy).map((g) => `trail:${g.id}`),
  ...PARTS.filter((p) => !p.unlockedBy).map((p) => `${p.slot}:${p.id}`),
])

function readSeen(): UnlockId[] {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]')
    return Array.isArray(raw) ? raw.filter((x): x is UnlockId => typeof x === 'string') : []
  } catch {
    return []
  }
}

const hintOf = (by: string | null): Localized => (by === 'all-eggs' ? S.allEggs : (EGGS.find((e) => e.id === by)?.hint ?? S.lockedHint))

interface Option {
  id: string
  /** 鎖的 id；null＝這個選項沒有鎖（發光色） */
  unlock: UnlockId | null
  name: Localized
  unlockedBy: string | null
  swatch: ReactNode
}

interface OptionsProps {
  label: string
  options: readonly Option[]
  value: string
  round?: boolean
  seen: readonly UnlockId[]
  onPick: (id: string) => void
  onLocked: (id: UnlockId) => void
  onHint: (id: UnlockId | null) => void
  onSeen: (id: UnlockId) => void
}

/** radiogroup：方向鍵移動（沒鎖的直接選上），鎖住的可聚焦但選不了 */
function Options({ label, options, value, round, seen, onPick, onLocked, onHint, onSeen }: OptionsProps) {
  const l = useLocalize()
  const hintId = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const [hint, setHint] = useState<Option | null>(null)
  const isLocked = (o: Option) => o.unlock !== null && !lifeStore.isUnlocked(o.unlock)
  const choose = (o: Option) => {
    if (isLocked(o)) onLocked(o.unlock!)
    else onPick(o.id)
  }
  const focusOn = (o: Option) => {
    const locked = isLocked(o)
    setHint(locked ? o : null)
    onHint(locked ? o.unlock : null)
    if (o.unlock && !locked && !DEFAULT_IDS.has(o.unlock)) onSeen(o.unlock)
  }
  const onKeyDown = (e: ReactKeyboardEvent, i: number) => {
    const next = nextIndex(e.key, i, options.length)
    if (next === null) return
    e.preventDefault()
    e.stopPropagation()
    refs.current[next]?.focus()
    if (!isLocked(options[next])) onPick(options[next].id)
  }
  return (
    <div className="hangar-group">
      <div className={`hangar-options${round ? ' hangar-options--round' : ''}`} role="radiogroup" aria-label={label}>
        {options.map((o, i) => {
          const locked = isLocked(o)
          const checked = o.id === value
          const fresh = !locked && o.unlock !== null && !DEFAULT_IDS.has(o.unlock) && !seen.includes(o.unlock)
          return (
            <button
              key={o.id}
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role="radio"
              className="hangar-option"
              aria-checked={checked}
              aria-disabled={locked || undefined}
              aria-describedby={locked ? hintId : undefined}
              aria-label={`${l(o.name)}${locked ? `（${l(S.locked)}）` : fresh ? `（${l(S.fresh)}）` : ''}`}
              tabIndex={checked ? 0 : -1}
              data-option={o.id}
              onClick={() => choose(o)}
              onKeyDown={(e) => onKeyDown(e, i)}
              onFocus={() => focusOn(o)}
              onPointerEnter={() => focusOn(o)}
            >
              <span className="hangar-option__swatch" aria-hidden="true">
                {o.swatch}
              </span>
              <span className="hangar-option__name" aria-hidden="true">
                {l(o.name)}
              </span>
              {locked && (
                <svg className="hangar-option__lock" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M3 5.5V4a3 3 0 0 1 6 0v1.5M2 5.5h8v5H2z" fill="none" stroke="currentColor" />
                </svg>
              )}
              {fresh && <i className="hangar-option__dot" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      <p id={hintId} className="hangar-hint font-hud" aria-live="polite">
        {hint && isLocked(hint) ? `▸ ${l(hintOf(hint.unlockedBy))}` : ''}
      </p>
    </div>
  )
}

/** 零件的線稿小圖示：槽的形狀＋第幾個變體的刻痕 */
function PartIcon({ slot, index }: { slot: PartSlot; index: number }) {
  const d: Record<PartSlot, string> = {
    thruster: 'M4 9h12l4 3-4 3H4z',
    antenna: 'M12 20V8M7 5a7 7 0 0 1 10 0',
    wing: 'M3 16 14 6h7L10 16z',
    charm: 'M12 4l2.5 5 5.5.8-4 3.9.9 5.3-4.9-2.6L7.1 19l.9-5.3-4-3.9 5.5-.8z',
  }
  return (
    <svg viewBox="0 0 24 24" className="hangar-part-icon">
      <path d={d[slot]} fill="none" stroke="currentColor" strokeWidth="1.4" />
      {Array.from({ length: index }, (_, i) => (
        <path key={i} d={`M${4 + i * 3} 22h2`} stroke="currentColor" strokeWidth="1.4" />
      ))}
    </svg>
  )
}

const dot = (color: string, rainbow = false) => (
  <i className="hangar-dot" style={{ background: rainbow ? 'conic-gradient(#ff4fd8, #ffb547, #5cffb0, #3de8ff, #9b7bff, #ff4fd8)' : color }} />
)

export default function Panel({ tier, initialTab, onClose }: { tier: Tier; initialTab: HangarTab; onClose: () => void }) {
  const l = useLocalize()
  const state = useSyncExternalStore(lifeStore.subscribe, lifeStore.get)
  const a = state.appearance
  const [panel, dispatch] = useReducer(panelReducer, undefined, () => initialPanel(TABS.includes(initialTab) ? initialTab : 'paint', readSeen()))
  const [draft, setDraft] = useState(a.name === DEFAULT_APPEARANCE.name ? '' : a.name)
  const root = useRef<HTMLDivElement | null>(null)
  const sheet = useRef<HTMLElement | null>(null)
  const stage = useRef<HTMLDivElement | null>(null)
  const angle = useRef<HTMLSpanElement | null>(null)
  const ring = useRef<SVGGElement | null>(null)
  const titleId = useId()
  const nameId = useId()
  const flat = tier === 'static'
  const hangar = guide.state.hangar

  // 焦點進第一個分頁；Esc 關；Tab 困在對話框裡
  useEffect(() => {
    const el = root.current
    if (!el) return
    el.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const items = [...el.querySelectorAll<HTMLElement>('button, input, [tabindex]')].filter((n) => n.tabIndex >= 0 && n.offsetParent !== null)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (!el.contains(active)) {
        e.preventDefault()
        first.focus()
      } else if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // 開啟動畫（DESIGN §5.5：框 → 字）；reduced-motion 直接出現
  useEffect(() => {
    const el = sheet.current
    if (!el || isReduced()) return
    const mobile = window.innerWidth < 900
    const tl = gsap.timeline()
    tl.fromTo(el, { opacity: 0, x: mobile ? 0 : 32, y: mobile ? 32 : 0 }, { opacity: 1, x: 0, y: 0, duration: motion.dur.fast, ease: motion.ease.enter })
    tl.fromTo(el.querySelectorAll('[data-beat]'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: motion.dur.fast, ease: motion.ease.enter, stagger: motion.stagger.items }, motion.dur.micro)
    return () => {
      tl.kill()
    }
  }, [])

  // 角度讀數與轉盤刻度跟著 3D 的 yaw（每幀，不進 state）
  useEffect(() => {
    if (flat) return
    const tick = () => {
      const deg = (((hangar.shown * 180) / Math.PI) % 360 + 360) % 360
      if (angle.current) angle.current.textContent = `θ ${String(Math.round(deg) % 360).padStart(3, '0')}°`
      ring.current?.setAttribute('transform', `rotate(${-deg.toFixed(1)})`)
      // 轉盤跟著 IRIS 的螢幕位置（在它腳下）
      const anchor = stage.current?.querySelector<HTMLElement>('.hangar-turntable')
      if (anchor) {
        const x = ((hangar.cx + 1) / 2) * window.innerWidth
        const y = ((1 - hangar.cy) / 2) * window.innerHeight + hangar.size * window.innerHeight * 0.55
        anchor.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translate(-50%, -50%)`
        anchor.style.width = `${Math.round(hangar.size * window.innerHeight * 1.9)}px`
      }
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [flat, hangar])

  useEffect(() => {
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(panel.seen))
    } catch {
      /* 無痕模式 */
    }
  }, [panel.seen])

  // 還原預設：第一次按變成確認，3 秒沒按就取消
  useEffect(() => {
    if (!panel.confirmReset) return
    const id = window.setTimeout(() => dispatch({ type: 'reset:cancel' }), 3000)
    return () => window.clearTimeout(id)
  }, [panel.confirmReset])

  // 拖曳旋轉；沒拖動的點擊＝點面板外，關閉
  const drag = useRef({ id: -1, x: 0, moved: 0, turned: 0, laps: 0 })
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    drag.current = { id: e.pointerId, x: e.clientX, moved: 0, turned: 0, laps: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
    hangar.dragging = true
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    d.x = e.clientX
    d.moved += Math.abs(dx)
    const dy = dx * 0.012
    hangar.yaw += dy
    d.turned += dy
    const laps = Math.floor(Math.abs(d.turned) / (Math.PI * 2))
    if (laps > d.laps) {
      d.laps = laps
      life.emit({ type: 'hangar:spin', turns: Math.abs(d.turned) / (Math.PI * 2) })
    }
  }
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (d.id !== e.pointerId) return
    d.id = -1
    hangar.dragging = false
    hangar.rest = nearestRest(hangar.yaw)
    if (d.moved < 6 && e.type === 'pointerup') onClose()
  }
  const onStageKey = (e: ReactKeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    hangar.rest += (e.key === 'ArrowLeft' ? -1 : 1) * (Math.PI / 6)
  }
  const lookAt = (slot: PartSlot) => {
    hangar.rest = nearestRest(hangar.yaw, SLOT_YAW[slot])
  }
  const shake = (id: UnlockId) => {
    hangar.shakeAt = performance.now() / 1000
    dispatch({ type: 'hint', id })
  }

  const common = {
    seen: panel.seen,
    onLocked: shake,
    onHint: (id: UnlockId | null) => dispatch({ type: 'hint', id }),
    onSeen: (id: UnlockId) => dispatch({ type: 'seen', id }),
  }
  const paints = useMemo<Option[]>(
    () =>
      PAINTS.map((p) => ({
        id: p.id,
        unlock: `paint:${p.id}`,
        name: p.name,
        unlockedBy: p.unlockedBy,
        swatch: (
          <span className="hangar-paint">
            <i style={{ background: p.hull }} />
            <i style={{ background: p.nacelle }} />
            <i style={{ background: p.wing }} />
          </span>
        ),
      })),
    [],
  )
  const glows = useMemo<Option[]>(() => GLOWS.filter((g) => g.id !== 'rainbow').map((g) => ({ id: g.id, unlock: null, name: g.name, unlockedBy: null, swatch: dot(g.color) })), [])
  const trails = useMemo<Option[]>(
    () => GLOWS.map((g) => ({ id: g.id, unlock: `trail:${g.id}`, name: g.name, unlockedBy: g.unlockedBy, swatch: dot(g.color, g.id === 'rainbow') })),
    [],
  )
  const partsOf = (slot: PartSlot): Option[] =>
    PARTS.filter((p) => p.slot === slot).map((p, i) => ({
      id: p.id,
      unlock: `${slot}:${p.id}`,
      name: p.name,
      unlockedBy: p.unlockedBy,
      swatch: <PartIcon slot={slot} index={i} />,
    }))

  const onName = (value: string) => {
    const next = [...value.replace(/[<>]/g, '')].slice(0, NAME_MAX).join('')
    setDraft(next)
    lifeStore.setAppearance({ name: sanitizeName(next) })
  }
  const custom = a.name !== DEFAULT_APPEARANCE.name
  const onTabKey = (e: ReactKeyboardEvent, i: number) => {
    const next = nextIndex(e.key, i, TABS.length)
    if (next === null || e.key === 'ArrowUp' || e.key === 'ArrowDown') return
    e.preventDefault()
    dispatch({ type: 'tab', tab: TABS[next] })
    root.current?.querySelector<HTMLElement>(`[data-tab="${TABS[next]}"]`)?.focus()
  }

  return createPortal(
    <div ref={root} className={`hangar${flat ? ' hangar--flat' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} data-lenis-prevent>
      {flat ? (
        <div className="hangar__backdrop" onClick={onClose} />
      ) : (
        <div
          ref={stage}
          className="hangar__stage"
          role="slider"
          tabIndex={0}
          aria-label={l(S.preview)}
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={0}
          aria-valuetext={l(S.drag)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onStageKey}
        >
          <div className="hangar-turntable" aria-hidden="true">
            <svg viewBox="-110 -110 220 220">
              <g ref={ring}>
                <circle r="100" className="hangar-turntable__ring" />
                <circle r="88" className="hangar-turntable__ticks" />
                <path d="M0 -100 V-78" className="hangar-turntable__mark" />
              </g>
            </svg>
            <span ref={angle} className="hangar-turntable__angle font-hud">
              θ 000°
            </span>
          </div>
          <span className="hangar__drag font-hud" aria-hidden="true">
            ⟲ {l(S.drag)}
          </span>
        </div>
      )}
      <section ref={sheet} className="hangar__panel">
        <span className="hangar__bg" aria-hidden="true" />
        <HudFrame code="HGR-01" />
        <header className="hangar__head" data-beat>
          <p className="hangar__label font-hud" aria-hidden="true">
            // HANGAR · IRIS-01
          </p>
          <button type="button" className="hud-btn hangar__close" onClick={onClose} aria-label={l(S.close)}>
            <span aria-hidden="true">✕</span> <kbd>Esc</kbd>
          </button>
          <h2 id={titleId} className="sr-only">
            {l(custom ? S.title(a.name) : S.titleDefault)}
          </h2>
          <label className="hangar__name-label font-hud" htmlFor={nameId}>
            {l(S.nameLabel)}
          </label>
          <input
            id={nameId}
            className="hangar__name font-display"
            type="text"
            value={draft}
            placeholder={DEFAULT_APPEARANCE.name}
            maxLength={NAME_MAX * 2}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
            onChange={(e) => onName(e.target.value)}
            onBlur={() => setDraft(lifeStore.get().appearance.name === DEFAULT_APPEARANCE.name ? '' : lifeStore.get().appearance.name)}
          />
        </header>

        {flat && (
          <div className="hangar__schematic" data-beat>
            <Schematic appearance={a} label={l(S.schematic)} />
          </div>
        )}

        <div className="hangar__tabs" role="tablist" aria-label={l(S.tabs)} data-beat>
          {TABS.map((tab, i) => (
            <button
              key={tab}
              type="button"
              role="tab"
              id={`${titleId}-tab-${tab}`}
              className="hangar__tab font-hud"
              data-tab={tab}
              aria-selected={panel.tab === tab}
              aria-controls={`${titleId}-panel`}
              tabIndex={panel.tab === tab ? 0 : -1}
              onClick={() => dispatch({ type: 'tab', tab })}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              {l(S.tab[tab])} <span aria-hidden="true">{tab.toUpperCase()}</span>
            </button>
          ))}
        </div>

        <div id={`${titleId}-panel`} className="hangar__body" role="tabpanel" aria-labelledby={`${titleId}-tab-${panel.tab}`} data-beat>
          {panel.tab === 'paint' && (
            <Options {...common} label={l(S.tab.paint)} options={paints} value={a.paint} onPick={(id) => lifeStore.setAppearance({ paint: id as typeof a.paint })} />
          )}
          {panel.tab === 'parts' &&
            PART_SLOTS.map((slot) => (
              <div key={slot} className="hangar__row" onFocus={() => lookAt(slot)} onPointerEnter={() => lookAt(slot)}>
                <h3 className="hangar__row-title font-hud">{l(S.slot[slot])}</h3>
                <Options
                  {...common}
                  label={l(S.slot[slot])}
                  options={partsOf(slot)}
                  value={a.parts[slot]}
                  onPick={(id) => lifeStore.setAppearance({ parts: { [slot]: id } })}
                />
              </div>
            ))}
          {panel.tab === 'logbook' && (
            <Suspense fallback={null}>
              <Logbook tier={tier} onJump={(tab) => dispatch({ type: 'tab', tab })} />
            </Suspense>
          )}
          {panel.tab === 'glow' && (
            <>
              <div className="hangar__row">
                <h3 className="hangar__row-title font-hud">{l(S.glow)}</h3>
                <Options {...common} round label={l(S.glow)} options={glows} value={a.glow} onPick={(id) => lifeStore.setAppearance({ glow: id as typeof a.glow })} />
              </div>
              <div className="hangar__row" onFocus={() => lookAt('thruster')} onPointerEnter={() => lookAt('thruster')}>
                <h3 className="hangar__row-title font-hud">{l(S.trail)}</h3>
                <Options {...common} round label={l(S.trail)} options={trails} value={a.trail} onPick={(id) => lifeStore.setAppearance({ trail: id as typeof a.trail })} />
              </div>
            </>
          )}
        </div>

        <footer className="hangar__foot" data-beat>
          <button
            type="button"
            className="hud-btn"
            data-action="reset"
            onClick={() => {
              if (!panel.confirmReset) return dispatch({ type: 'reset:ask' })
              lifeStore.resetAppearance()
              setDraft('')
              dispatch({ type: 'reset:done' })
            }}
          >
            {l(panel.confirmReset ? S.resetConfirm : S.reset)}
          </button>
          <button type="button" className="hud-btn hangar__done" data-action="done" onClick={onClose}>
            {l(S.done)}
          </button>
        </footer>
      </section>
    </div>,
    document.body,
  )
}
