/**
 * 機庫的 DOM 層（MW-22，LIFE.md §4）：LifeRoot 閒置後掛上。這個 chunk 只有 IRIS 按鈕、快捷鍵 H、
 * 把存檔的外觀交給引擎；面板（Panel.tsx）第一次打開才載。
 */
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { guide, hashRoute, scrollLock, useBodyAnchor, voyage } from '../../engine'
import { useLocalize } from '../../i18n'
import { life, lifeStore, DEFAULT_APPEARANCE } from '..'
import type { LifeDomProps } from '../types'
import { hangarPose, isDefaultAppearance, resolveLook } from './look'
import type { HangarTab } from './reducer'
import { S } from './strings'
import './hangar.css'

const Panel = lazy(() => import('./Panel'))
const HINT_KEY = 'life-hangar-hint'

declare global {
  interface Window {
    /** 給 console 介面（MW-23 的 `iris.hangar()`／`iris.logbook()`）與驗收腳本 */
    __hangar?: { open: (tab?: HangarTab) => void; close: () => void }
  }
}

const typing = (el: EventTarget | null): boolean =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

export default function HangarDom({ tier }: LifeDomProps) {
  const l = useLocalize()
  const state = useSyncExternalStore(lifeStore.subscribe, lifeStore.get)
  const appearance = state.appearance
  const [open, setOpen] = useState<HangarTab | null>(null)
  const button = useRef<HTMLButtonElement | null>(null)
  const flat = tier === 'static'

  // 存檔的外觀 → 引擎（預設外觀不用送：引擎就不會去載外觀的 chunk）
  const sent = useRef(false)
  useEffect(() => {
    if (!sent.current && isDefaultAppearance(appearance)) return
    sent.current = true
    guide.setLook(resolveLook(appearance))
  }, [appearance])

  const openHangar = useCallback((tab: HangarTab = 'paint') => {
    // 跟 case study 互斥；其他覆蓋層鎖著主捲動時也不開
    if (hashRoute.caseSlug || voyage.state.locked) return
    setOpen((cur) => cur ?? tab)
  }, [])
  const closeHangar = useCallback(() => setOpen(null), [])

  // 開著的時候：鎖主捲動、IRIS 進機庫姿勢
  const isOpen = open !== null
  useEffect(() => {
    if (!isOpen) return
    scrollLock(true)
    // 內容面板淡出：預覽用的是主畫面的 IRIS（在 canvas 上），不能被 DOM 蓋住
    document.documentElement.classList.add('is-hangar')
    sent.current = true
    guide.setLook(resolveLook(lifeStore.get().appearance))
    const pose = () => guide.setHangar({ open: true, ...hangarPose(window.innerWidth, window.innerHeight) })
    pose()
    window.addEventListener('resize', pose)
    life.emit({ type: 'hangar:open' })
    const back = button.current
    return () => {
      window.removeEventListener('resize', pose)
      guide.setHangar({ open: false })
      document.documentElement.classList.remove('is-hangar')
      scrollLock(false)
      life.emit({ type: 'hangar:close' })
      back?.focus({ preventScroll: true })
    }
  }, [isOpen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'h' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing(e.target)) return
      openHangar()
    }
    window.addEventListener('keydown', onKey)
    window.__hangar = { open: openHangar, close: closeHangar }
    if (new URLSearchParams(location.search).get('debug') === '1') Object.assign(window, { __life: { bus: life, store: lifeStore } })
    return () => {
      window.removeEventListener('keydown', onKey)
      delete window.__hangar
    }
  }, [openHangar, closeHangar])

  // IRIS 睡／醒（LIFE.md §6.2）：引擎的狀態機切換時發事件
  useEffect(() => {
    let sleptAt = guide.state.mode === 'sleep' ? performance.now() : 0
    return guide.subscribe(() => {
      const asleep = guide.state.mode === 'sleep'
      if (asleep && !sleptAt) {
        sleptAt = performance.now()
        life.emit({ type: 'iris:sleep' })
      } else if (!asleep && sleptAt) {
        life.emit({ type: 'iris:wake', sleptMs: performance.now() - sleptAt })
        sleptAt = 0
      }
    })
  }, [])

  // 全鏈唯一一句主動提示：第一次到 origin、停 4 秒（每個 session 一次）
  useEffect(() => {
    let timer = 0
    const off = voyage.onStation((s) => {
      window.clearTimeout(timer)
      if (s.station?.sectorId !== 'origin') return
      try {
        if (sessionStorage.getItem(HINT_KEY)) return
      } catch {
        return
      }
      timer = window.setTimeout(() => {
        if (voyage.state.locked || voyage.state.station?.sectorId !== 'origin') return
        try {
          sessionStorage.setItem(HINT_KEY, '1')
        } catch {
          /* 無痕模式 */
        }
        guide.say(S.hint, { duration: 4500 })
      }, 4000)
    })
    return () => {
      window.clearTimeout(timer)
      off()
    }
  }, [])

  // 按鈕跟著 3D 的 IRIS；沒有 3D（static、還沒載好）就停在右下角
  useBodyAnchor('guide', (a) => {
    const el = button.current
    if (!el) return
    const on = !flat && !!a?.visible
    if (on) {
      const size = Math.max(44, Math.round(a.r * 2.2))
      el.style.width = el.style.height = `${size}px`
      el.style.transform = `translate3d(${Math.round(a.x - size / 2)}px, ${Math.round(a.y - size / 2)}px, 0)`
    } else if (el.style.transform) {
      el.style.transform = el.style.width = el.style.height = ''
    }
    if (el.classList.contains('is-anchored') !== on) el.classList.toggle('is-anchored', on)
  })

  const hover = (on: boolean) => {
    guide.state.hangar.hover = on
  }
  const custom = appearance.name !== DEFAULT_APPEARANCE.name
  const glow = resolveLook(appearance).glow
  return (
    <>
      <button
        ref={button}
        type="button"
        className="hangar-btn font-hud"
        aria-label={l(custom ? S.open(appearance.name) : S.openDefault)}
        aria-haspopup="dialog"
        aria-keyshortcuts="H"
        style={{ '--hangar-glow': glow } as React.CSSProperties}
        onClick={() => openHangar()}
        onPointerEnter={() => hover(true)}
        onPointerLeave={() => hover(false)}
        onFocus={() => hover(true)}
        onBlur={() => hover(false)}
      >
        <img className="hangar-btn__icon" src="/models/posters/iris.webp" alt="" width="44" height="44" loading="lazy" />
        <span className="hangar-btn__tag" aria-hidden="true">
          // HANGAR
        </span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <Panel tier={tier} initialTab={open} onClose={closeHangar} />
        </Suspense>
      )}
    </>
  )
}
