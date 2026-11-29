/**
 * 深空信箱 DEEP FIELD（彩蛋 hidden-lane 的覆蓋層，LIFE.md §5.1 #11）：訪客主動要的，可以 Esc 關。
 * dialog：焦點困住、Esc 關、關了焦點回原處。統計只放程式算得出來的（彩蛋進度、這次航程的站數）。
 */
import { useEffect, useId, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { scrollLock, voyage } from '../../engine'
import { useLocalize } from '../../i18n'
import { HudFrame } from '../../ui/HudFrame'
import { EGGS, lifeStore } from '..'
import { E } from './strings'

export default function DeepField({ stations, onClose }: { stations: number; onClose: () => void }) {
  const l = useLocalize()
  const state = useSyncExternalStore(lifeStore.subscribe, lifeStore.get)
  const found = EGGS.filter((e) => state.progress.eggs[e.id]).length
  const total = voyage.state.layout.stations.length
  const root = useRef<HTMLDivElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    const el = root.current
    scrollLock(true)
    el?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab' || !el) return
      const items = [...el.querySelectorAll<HTMLElement>('button')]
      const first = items[0]
      const last = items[items.length - 1]
      if (!el.contains(document.activeElement)) {
        e.preventDefault()
        first?.focus()
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      scrollLock(false)
      back?.focus?.({ preventScroll: true })
    }
  }, [onClose])

  return createPortal(
    <div ref={root} className="deep-field" role="dialog" aria-modal="true" aria-labelledby={titleId} data-lenis-prevent>
      <div className="deep-field__backdrop" onClick={onClose} />
      <section className="deep-field__card">
        <HudFrame code="DF-00" cut={10} />
        <p className="deep-field__label font-hud" aria-hidden="true">
          {l(E.deep.label)}
        </p>
        <h2 id={titleId} className="deep-field__title font-display">
          {l(E.deep.title)}
        </h2>
        <p className="deep-field__text">{l(E.deep.thanks)}</p>
        <p className="deep-field__text deep-field__tech">{l(E.deep.tech)}</p>
        <ul className="deep-field__stats font-hud">
          <li>{l(E.deep.stations(stations, total))}</li>
          <li>{l(E.deep.eggs(found, EGGS.length))}</li>
        </ul>
        <div className="deep-field__actions">
          <button
            type="button"
            className="hud-btn"
            onClick={() => {
              onClose()
              voyage.goTo('signal')
            }}
          >
            {l(E.deep.back)}
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={() => {
              onClose()
              // 等這個對話框把捲動鎖還回去，機庫才開得了
              window.setTimeout(() => window.__hangar?.open('logbook'), 0)
            }}
          >
            {l(E.deep.logbook)}
          </button>
          <button type="button" className="hud-btn deep-field__close" onClick={onClose} aria-label={l(E.deep.close)}>
            <span aria-hidden="true">✕</span> <kbd>Esc</kbd>
          </button>
        </div>
      </section>
    </div>,
    document.body,
  )
}
