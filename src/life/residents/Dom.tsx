/**
 * 宇宙居民的 DOM（MW-21，LIFE.md §2.7）：鎖定框的命中體、台詞泡泡、打招呼鈕（G）、點擊的火花。
 * 由 LifeRoot 在頁面閒下來之後掛上。居民本身在 3D（src/life/scene），兩邊用 ./bridge 溝通；
 * 每幀的位置直接改 style，不進 React state。static tier 沒有居民：這裡什麼都不畫。
 */
import { useEffect, useReducer, useRef } from 'react'
import { gsap, motion, voyage } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { ScrambleText } from '../../ui'
import { life } from '../bus'
import { getResident } from '../catalog'
import { lifeStore } from '../store'
import type { LifeDomProps } from '../types'
import { bridge } from './bridge'
import { STRINGS } from './strings'
import './residents.css'

/** 命中體至少 44×44px */
const MIN_HIT = 22
const SPARKS = 8
const SPARK_REACH = 28

function Layer() {
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const l = useLocalize()
  const { language } = useLanguage()
  const lock = useRef<HTMLDivElement | null>(null)
  const bubble = useRef<HTMLDivElement | null>(null)
  const sparks = useRef<HTMLDivElement | null>(null)

  useEffect(() => bridge.subscribe(rerender), [])

  // 每幀：鎖定框與泡泡跟著居民的螢幕座標
  useEffect(
    () =>
      bridge.onFrame(() => {
        const h = bridge.state.hover
        const box = lock.current
        if (h && box) {
          const r = Math.max(MIN_HIT, h.sr)
          box.style.transform = `translate3d(${h.sx - r}px, ${h.sy - r}px, 0)`
          box.style.width = box.style.height = `${r * 2}px`
        }
        const b = bridge.state.bubble
        const el = bubble.current
        if (b && el) {
          // 錨在居民上方 16px，超出螢幕就夾回來
          const w = el.offsetWidth
          const hgt = el.offsetHeight
          const x = Math.min(Math.max(8, b.anchor.sx - w / 2), window.innerWidth - w - 8)
          const y = Math.min(Math.max(8, b.anchor.sy - Math.max(MIN_HIT, b.anchor.sr) - 16 - hgt), window.innerHeight - hgt - 8)
          el.style.transform = `translate3d(${x}px, ${y}px, 0)`
        }
      }),
    [],
  )

  // 直式的保險：量面板（.glass）實際的上緣，3D 那邊的禁區照這個（有些站的卡片比 58% 高）
  useEffect(() => {
    const measure = () => {
      let top = 1
      if (window.innerWidth / window.innerHeight < 0.8) {
        for (const el of document.querySelectorAll<HTMLElement>('main .glass')) {
          const r = el.getBoundingClientRect()
          if (r.width < window.innerWidth * 0.5 || r.height < 40 || r.bottom < 0 || r.top > window.innerHeight) continue
          if (el.closest('[data-absent]')) continue
          top = Math.min(top, Math.max(0, r.top) / window.innerHeight)
        }
      }
      bridge.state.panelTop = top
      // 小行星帶被選中的石頭（DOM，在 canvas 上面）：居民不要貼在它後面
      const rock = document.querySelector<HTMLElement>('.belt-rock.is-on')
      const rr = rock && !rock.closest('[data-absent]') ? rock.getBoundingClientRect() : null
      const avoid = bridge.state.avoid
      avoid.r = rr && rr.width > 8 ? Math.max(rr.width, rr.height) / 2 : 0
      if (rr) {
        avoid.x = rr.left + rr.width / 2
        avoid.y = rr.top + rr.height / 2
      }
    }
    measure()
    const id = window.setInterval(measure, 300)
    return () => window.clearInterval(id)
  }, [])

  // 點到居民：迸幾道短線（跟 ClickSpark 同一個樣式）
  useEffect(
    () =>
      bridge.onSpark((x, y) => {
        const host = sparks.current
        if (!host) return
        for (let i = 0; i < SPARKS; i++) {
          const angle = (i / SPARKS) * Math.PI * 2
          const line = document.createElement('i')
          line.className = 'ui-spark__line'
          line.style.left = `${x}px`
          line.style.top = `${y}px`
          host.appendChild(line)
          gsap.fromTo(
            line,
            { x: 0, y: 0, rotation: (angle * 180) / Math.PI, opacity: 1 },
            {
              x: Math.cos(angle) * SPARK_REACH,
              y: Math.sin(angle) * SPARK_REACH,
              opacity: 0,
              duration: motion.dur.fast,
              ease: motion.ease.enter,
              onComplete: () => line.remove(),
            },
          )
        }
      }),
    [],
  )

  // 快捷鍵 G：對離畫面中心最近的可點居民打招呼
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'g' && e.key !== 'G') return
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || voyage.state.locked) return
      const t = e.target
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      bridge.greet?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const { hover, nearest, bubble: said } = bridge.state
  // 打招呼鈕在不在（<html data-greet>）：手機上 IRIS 的泡泡跟它同一排，要讓出位置
  const greeting = !!nearest
  useEffect(() => {
    if (!greeting) return
    document.documentElement.dataset.greet = ''
    return () => {
      delete document.documentElement.dataset.greet
    }
  }, [greeting])
  const nearestName = nearest ? l(getResident(nearest.kind).name) : ''

  return (
    <div className="life-residents" data-lang={language}>
      {/* Reticle 靠 [data-reticle] 收成鎖定框；它也是點擊的命中體（實際的反應在 3D 那邊聽 window 的 click） */}
      <div ref={lock} className={`life-lock${hover ? ' is-on' : ''}`} data-reticle aria-hidden="true" />
      {/* 裝飾性的對白不念（等價資訊在收集冊） */}
      <div ref={bubble} className={`life-bubble font-hud${said ? ' is-on' : ''}`} aria-live="off" aria-hidden="true">
        {said && (
          <>
            <span className="life-bubble__name">// {getResident(said.kind).name.en.toUpperCase()}</span>
            <ScrambleText key={`${said.id}-${language}`} as="div" text={l(said.line)} duration={motion.dur.fast} />
          </>
        )}
      </div>
      {nearest && (
        <button type="button" className="life-greet hud-btn font-hud" aria-keyshortcuts="G" onClick={() => bridge.greet?.()}>
          <kbd>G</kbd>
          <span>
            {l(STRINGS.greet)}
            <span className="sr-only">{l(STRINGS.greetTo(nearestName))}</span>
          </span>
        </button>
      )}
      <div ref={sparks} className="life-sparks" aria-hidden="true" />
    </div>
  )
}

export default function ResidentsDom({ tier }: LifeDomProps) {
  // 驗收與 MW-23 的腳本用：?debug=1 時 window.__life = { bus, store }
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('debug') === '1') Object.assign(window, { __life: { bus: life, store: lifeStore } })
  }, [])
  // static／reduced-motion：沒有居民
  if (tier === 'static') return null
  return <Layer />
}
