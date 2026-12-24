/**
 * 彩蛋的 DOM 層（MW-23，LIFE.md §5）：LifeRoot 閒置後掛上（不在首屏）。
 *
 * - 偵測器：鍵盤（konami、訊號站之後的 ↓）、字標連點、bus 事件（居民／機庫／IRIS）、航程（全程、深夜）。
 *   全部「旁聽」：不 preventDefault、不攔方向鍵，正常操作的結果不變。
 * - 找到時：lifeStore.findEgg → `egg:found` → 回饋（IRIS 台詞、閃一下、各彩蛋自己的動畫）＋通知小卡（排隊）。
 * - 入口：找到過才出現的計數 `◈ n/14`、快捷鍵 L、console `iris.logbook()`；收集冊本體在機庫的分頁（Logbook.tsx，打開才載）。
 * - 3D 的回饋（彩虹星線、極光、八角框、訊號站脈衝）在 src/life/scene/eggs，透過 ./fx 的共用狀態溝通。
 */
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { anchorStore, FAR_STAR, guide, useBodyAnchor, voyage } from '../../engine'
import { useLocalize } from '../../i18n'
import { CREATURE_KINDS, EGGS, getEgg, getResident, life, lifeStore } from '..'
import type { EggId, LifeDomProps, UnlockId } from '../types'
import { installConsole } from './console'
import { burstCounter, createQueue, eggOfEvent, hasAllCreatures, hasAllLocals, hourOverride, isKnockTarget, isNight, konamiDetector, tapCounter, voyageTracker } from './detectors'
import { eggFx, nowSec } from './fx'
import { unlockName } from './names'
import { E } from './strings'
import './eggs.css'

const DeepField = lazy(() => import('./DeepField'))

const TOAST_MS = 4000
const NIGHT_DWELL_MS = 10_000

const narrowMq = window.matchMedia('(max-width: 899px)')
const onNarrow = (cb: () => void) => {
  narrowMq.addEventListener('change', cb)
  return () => narrowMq.removeEventListener('change', cb)
}

const typing = (el: EventTarget | null): boolean =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
const modified = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey

/** 元素實際看得見的程度：自己到 <main> 一路的 opacity 相乘（visibility: hidden 算 0） */
function shownOpacity(el: HTMLElement): number {
  let o = 1
  for (let n: HTMLElement | null = el; n && n.tagName !== 'MAIN'; n = n.parentElement) {
    const cs = getComputedStyle(n)
    if (cs.visibility === 'hidden' || cs.display === 'none') return 0
    o *= Number(cs.opacity)
    if (o < 0.08) return o
  }
  return o
}

const openLogbook = (focus?: EggId) => {
  if (focus) eggFx.focusEgg = focus
  window.__hangar?.open('logbook')
}

/** 航程到底了嗎（訊號站之後）：3D 版看最後一站／捲到底；static 看頁面底 */
function atVoyageEnd(): boolean {
  const { state } = voyage
  if (state.flat) return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
  const stations = state.layout.stations
  return state.station?.index === stations.length - 1 || state.raw >= state.layout.maxVh - 1
}

interface Toast {
  key: number
  egg: EggId
  unlocks: readonly UnlockId[]
}

/** IRIS 頭上的小回饋（MW-24）：dizzy 三顆繞圈的小星星、pip-friend 往上飄的愛心。跟著 3D 的 IRIS；沒有 3D 就不畫 */
type IrisFxKind = 'dizzy' | 'hearts'
const IRIS_FX_MS = 2000
const IRIS_FX_OF: Partial<Record<EggId, IrisFxKind>> = { dizzy: 'dizzy', 'pip-friend': 'hearts' }

function IrisFx({ kind }: { kind: IrisFxKind }) {
  const ref = useRef<HTMLDivElement | null>(null)
  useBodyAnchor('guide', (a) => {
    const el = ref.current
    if (!el) return
    el.style.opacity = a?.visible ? '1' : '0'
    if (a?.visible) el.style.transform = `translate3d(${Math.round(a.x)}px, ${Math.round(a.y - a.r * 0.9)}px, 0)`
  })
  return (
    <div ref={ref} className={`egg-iris egg-iris--${kind}`} aria-hidden="true" style={{ opacity: 0 }}>
      {[0, 1, 2].map((i) => (
        <i key={i} style={{ '--i': i } as React.CSSProperties}>
          {kind === 'dizzy' ? '✦' : '♥'}
        </i>
      ))}
    </div>
  )
}

export default function EggsDom({ tier }: LifeDomProps) {
  const l = useLocalize()
  const state = useSyncExternalStore(lifeStore.subscribe, lifeStore.get)
  const found = EGGS.filter((e) => state.progress.eggs[e.id]).length
  const [toast, setToast] = useState<Toast | null>(null)
  const [deep, setDeep] = useState(false)
  const [irisFx, setIrisFx] = useState<{ kind: IrisFxKind; key: number } | null>(null)
  const star = useRef<HTMLButtonElement | null>(null)
  const host = useRef<HTMLDivElement | null>(null)
  const flat = tier === 'static'
  const tierRef = useRef(tier)
  tierRef.current = tier
  const tracker = useRef(voyageTracker()).current

  /* ── 通知佇列 ── */
  const queue = useRef(createQueue<Toast>()).current
  const seq = useRef(0)
  useEffect(() => {
    if (!toast) return
    let id = 0
    const done = () => {
      // 面板還在捲、通知被退掉的時候不算看過：停定後再留一下
      if (document.documentElement.dataset.dock === 'away') id = window.setTimeout(done, 1500)
      else setToast(queue.shift() ?? null)
    }
    id = window.setTimeout(done, TOAST_MS)
    return () => window.clearTimeout(id)
  }, [toast, queue])

  useEffect(() => {
    document.documentElement.toggleAttribute('data-toast', !!toast)
    return () => document.documentElement.removeAttribute('data-toast')
  }, [toast])

  const find = useCallback((egg: EggId) => {
    // static 觸發不了的不算（理論上也不會有事件進來）
    if (tierRef.current === 'static' && !getEgg(egg).worksInStatic) return
    lifeStore.findEgg(egg)
  }, [])

  /* ── 找到之後：回饋＋通知 ── */
  useEffect(
    () =>
      life.on('egg:found', ({ egg, unlocks }) => {
        const def = getEgg(egg)
        const t = { key: ++seq.current, egg, unlocks }
        if (queue.push(t)) setToast(t)
        guide.say(def.line, { duration: 3500 })
        guide.state.hangar.pulseAt = nowSec()
        feedback(egg)
        const kind = IRIS_FX_OF[egg]
        if (kind) setIrisFx({ kind, key: t.key })
      }),
    [queue],
  )
  useEffect(() => {
    if (!irisFx) return
    const id = window.setTimeout(() => setIrisFx(null), IRIS_FX_MS)
    return () => window.clearTimeout(id)
  }, [irisFx])

  /* ── bus 事件 → 彩蛋；遇過誰（MW-21 只發事件，記錄是這裡的事） ── */
  useEffect(() => {
    const checkSets = () => {
      const met = lifeStore.get().progress.met
      if (hasAllCreatures(met)) find('all-creatures')
      if (hasAllLocals(met)) find('all-locals')
    }
    checkSets()
    const offs = [
      life.on('resident:poke', (e) => {
        if (lifeStore.meet(e.kind)) checkSets()
      }),
      life.on('body:knock', (e) => {
        if (!isKnockTarget(e.body)) return
        eggFx.knockBody = e.body
        eggFx.knockCount = e.count
        if (e.count === 3 || e.count === 5 || e.count === 7) eggFx.knockAt = nowSec()
      }),
      life.onAny((e) => {
        const egg = eggOfEvent(e)
        if (egg) find(egg)
      }),
    ]
    return () => offs.forEach((off) => off())
  }, [find])

  /* ── 鍵盤：konami、L、訊號站之後的 ↓ ── */
  const deepOpen = useRef(false)
  deepOpen.current = deep
  const openDeep = useCallback(() => {
    if (deepOpen.current) return
    find('hidden-lane')
    // IRIS 往遠方那顆恆星看，再開信箱
    guide.focus(FAR_STAR)
    window.setTimeout(() => setDeep(true), flat ? 0 : 600)
  }, [find, flat])

  useEffect(() => {
    const konami = konamiDetector()
    const lane = burstCounter(3, 4000)
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || modified(e)) return
      if (konami(e.key)) find('konami')
      if (e.repeat) return
      if (e.key.toLowerCase() === 'l' && !deepOpen.current) openLogbook()
      if ((e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'End' || (e.key === ' ' && !e.shiftKey)) && !voyage.state.locked) {
        if (atVoyageEnd()) {
          if (lane.hit(performance.now())) openDeep()
        } else lane.reset()
      }
    }
    // 滾輪：一次手勢只算一格（觸控板會連發）
    let lastWheel = 0
    const onWheel = (e: WheelEvent) => {
      const now = performance.now()
      const fresh = now - lastWheel > 220
      lastWheel = now
      if (!fresh || e.deltaY <= 0 || voyage.state.locked) return
      if (atVoyageEnd()) {
        if (lane.hit(now)) openDeep()
      } else lane.reset()
    }
    // 觸控：到底後再往上滑（手指往上＝往下捲）
    let touchY = 0
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0
    }
    const onTouchEnd = (e: TouchEvent) => {
      const dy = (e.changedTouches[0]?.clientY ?? touchY) - touchY
      if (dy > -40 || voyage.state.locked) return
      if (atVoyageEnd()) {
        if (lane.hit(performance.now())) openDeep()
      } else lane.reset()
    }
    // 觸控版 konami：2 秒內連點 ROY.DEV 字標 7 下（第 1 下照常回起點）
    const brand = tapCounter(7, 2000)
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('.topbar__brand') && brand(performance.now())) find('konami')
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
      document.removeEventListener('click', onClick, true)
    }
  }, [find, openDeep])

  /* ── hidden-lane 的另一個入口（MW-24）：飛進訊號站那一段，點訊號站後面那顆遠方恆星。
        3D 把它的螢幕位置寫在 eggFx.star（只有在訊號站那一區）；這裡每 200ms 擺一次命中體（44px），被面板蓋到就收起來
        （到站後面板會蓋住它：桌機、手機都是飛近的那一段點得到） ── */
  useEffect(() => {
    if (flat) return
    const place = () => {
      const el = star.current
      if (!el) return
      const { x, y, on } = eggFx.star
      let show = on && !voyage.state.locked
      if (show) {
        for (const g of document.querySelectorAll<HTMLElement>('main .glass')) {
          if (g.closest('[data-absent]')) continue
          const r = g.getBoundingClientRect()
          if (r.width > 40 && x > r.left - 22 && x < r.right + 22 && y > r.top - 22 && y < r.bottom + 22) {
            show = false
            break
          }
        }
      }
      if (show) el.style.transform = `translate3d(${Math.round(x - 22)}px, ${Math.round(y - 22)}px, 0)`
      if (el.hidden === show) el.hidden = !show
    }
    const id = window.setInterval(place, 200)
    return () => window.clearInterval(id)
  }, [flat])

  /* ── 全程航行：同一次造訪 14 站都到過、停在最後一站 ── */
  useEffect(() => {
    const visit = () => {
      const st = voyage.state.station
      if (st && tracker.visit(st.index, voyage.state.layout.stations.length)) find('full-voyage')
    }
    visit()
    return voyage.onStation(visit)
  }, [find, tracker])

  /* ── 深夜特別天空：00:00–04:59，停留滿 10 秒（分頁看不到的時間不算） ── */
  useEffect(() => {
    const hour = hourOverride(location.search) ?? new Date().getHours()
    if (!isNight(hour)) return
    eggFx.aurora = true
    document.documentElement.classList.add('is-aurora')
    let left = NIGHT_DWELL_MS
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      if (document.visibilityState === 'visible') left -= now - last
      last = now
      if (left <= 0) {
        window.clearInterval(id)
        find('night-sky')
      }
    }, 500)
    return () => {
      window.clearInterval(id)
      eggFx.aurora = false
      document.documentElement.classList.remove('is-aurora')
    }
  }, [find])

  /* ── console ── */
  useEffect(() => {
    // 驗收腳本用（?debug=1）
    if (new URLSearchParams(location.search).get('debug') === '1') Object.assign(window, { __eggFx: eggFx, __guide: guide, __anchors: anchorStore })
  }, [])
  useEffect(
    () =>
      installConsole({
        hello: () => find('console'),
        hangar: () => window.__hangar?.open(),
        logbook: () => openLogbook(),
      }),
    [find],
  )

  /* ── 不壓面板：桌機左下角那塊被可見的面板蓋到時，通知與計數換到右側（每 400ms 量一次；手機在 CSS 裡固定放上方） ── */
  const visible = found > 0 || toast !== null
  useEffect(() => {
    if (!visible) return
    const root = document.documentElement
    const measure = () => {
      let hit = false
      if (window.innerWidth >= 900) {
        const zone = { left: 0, right: Math.min(window.innerWidth, 420), top: window.innerHeight - 240, bottom: window.innerHeight }
        for (const el of document.querySelectorAll<HTMLElement>('main .glass, main .launch__copy')) {
          const r = el.getBoundingClientRect()
          if (r.width < 40 || r.height < 40) continue
          if (r.left < zone.right && r.right > zone.left && r.top < zone.bottom && r.bottom > zone.top) {
            // 看得見才算：進場／退場到一半的面板（還標著 data-absent）也要讓（MW-24）
            if (shownOpacity(el) < 0.08) continue
            hit = true
            break
          }
        }
      }
      if (root.classList.contains('egg-dodge') !== hit) root.classList.toggle('egg-dodge', hit)
      // 不壓 IRIS 與它的對話泡泡（MW-24）：通知跟 IRIS 那一塊（泡泡在它左上方）重疊時，整張往上讓
      const el = host.current
      const card = el?.firstElementChild
      const iris = anchorStore.get('guide')
      let lift = 0
      if (el && card && iris?.visible && window.innerWidth >= 900) {
        const now = parseFloat(el.style.getPropertyValue('--egg-lift')) || 0
        const r = card.getBoundingClientRect()
        const top = iris.y - iris.r - 84
        const left = iris.x - 340
        const right = iris.x + Math.max(iris.r, 22) + 8
        // 用沒有讓位時的位置判斷，才不會一下讓一下回
        if (r.left < right && r.right > left && r.bottom + now > top && r.top + now < iris.y + iris.r + 8) lift = Math.max(0, Math.round(r.bottom + now - top + 12))
      }
      el?.style.setProperty('--egg-lift', `${lift}px`)
    }
    measure()
    const id = window.setInterval(measure, 400)
    // 通知剛出來那一幀就量一次（等版面排好）
    const raf = requestAnimationFrame(measure)
    return () => {
      window.clearInterval(id)
      cancelAnimationFrame(raf)
      root.classList.remove('egg-dodge')
    }
  }, [visible, toast])

  const closeDeep = useCallback(() => {
    setDeep(false)
    guide.focus(null)
  }, [])

  const t = toast ? getEgg(toast.egg) : null
  // 手機：計數放進頂列那一排（原本在頂列下面自己一排，矮螢幕會壓到面板；MW-31）
  const narrow = useSyncExternalStore(onNarrow, () => narrowMq.matches)
  const slot = narrow ? document.querySelector('.topbar__actions') : null
  const counter = found > 0 && (
    <button
      type="button"
      className="egg-counter font-hud"
      aria-label={l(E.counter(found, EGGS.length))}
      aria-keyshortcuts="L"
      onClick={() => openLogbook()}
    >
      <span aria-hidden="true">
        <i className="egg-counter__mark">◈ </i>
        {found}/{EGGS.length}
      </span>
    </button>
  )
  return (
    <>
      <div ref={host} className="egg-toast-host" role="status" aria-live="polite">
        {toast && t && (
          <button
            key={toast.key}
            type="button"
            className={`egg-toast font-hud${flat ? ' is-flat' : ''}`}
            data-egg={toast.egg}
            aria-label={l(E.toastOpen(l(t.name)))}
            onClick={() => {
              openLogbook(toast.egg)
              setToast(queue.shift() ?? null)
            }}
          >
            <span className="egg-toast__label">{toast.egg === 'full-voyage' ? l(E.voyageComplete) : l(E.toastLabel)}</span>
            <span className="egg-toast__name">{l(t.name)}</span>
            {toast.egg === 'all-creatures' && !flat && (
              // 四張生物圖卡依序翻開
              <span className="egg-toast__cards" aria-hidden="true">
                {CREATURE_KINDS.map((k, i) => (
                  <img key={k} src={getResident(k).card} alt="" width="56" height="56" style={{ '--i': i } as React.CSSProperties} />
                ))}
              </span>
            )}
            <span className="egg-toast__unlock">
              {toast.unlocks.length ? `${l(E.unlock)}${toast.unlocks.map((u) => l(unlockName(u))).join('、')}` : l(E.achievement)}
            </span>
          </button>
        )}
      </div>
      {slot ? createPortal(counter, slot) : counter}
      {irisFx && !flat && <IrisFx key={irisFx.key} kind={irisFx.kind} />}
      {!flat && (
        <button ref={star} type="button" className="egg-star" hidden tabIndex={-1} aria-hidden="true" onClick={openDeep}>
          <span>✦</span>
        </button>
      )}
      {deep && (
        <Suspense fallback={null}>
          <DeepField stations={tracker.count()} onClose={closeDeep} />
        </Suspense>
      )}
    </>
  )
}

/** 各彩蛋自己的回饋（≤ 2 秒、不鎖捲動、不擋面板） */
function feedback(egg: EggId) {
  const root = document.documentElement
  const flash = (cls: string, ms: number) => {
    root.classList.add(cls)
    window.setTimeout(() => root.classList.remove(cls), ms)
  }
  switch (egg) {
    case 'konami':
      eggFx.rainbowAt = nowSec()
      flash('egg-rainbow', 1500)
      break
    case 'dizzy':
      guide.state.hangar.shakeAt = nowSec()
      break
    case 'captain-name':
      // IRIS 立正（面向訪客、挺直）
      guide.state.hangar.saluteAt = nowSec()
      break
    case 'lullaby':
      // 睡醒伸個懶腰
      guide.state.hangar.stretchAt = nowSec()
      break
    case 'all-locals':
      // 星圖上九顆作品星球的節點依序亮起
      flash('egg-starmap', 2400)
      break
    case 'console': {
      // IRIS 的鏡頭變綠閃一下，再換回原本的外觀
      const before = guide.state.look
      guide.setLook({ ...before, glow: '#5cffb0' })
      window.setTimeout(() => {
        if (guide.state.look.glow === '#5cffb0' && guide.state.look !== before) guide.setLook(before)
      }, 1000)
      break
    }
    case 'pip-friend':
      // 皮普搭便車：自動裝上
      lifeStore.setAppearance({ parts: { charm: 'pip' } })
      break
    case 'full-voyage':
      eggFx.voyageAt = nowSec()
      // 左下角的航段讀數換成 VOYAGE COMPLETE（CSS，6 秒）
      flash('egg-voyage', 6000)
      break
    default:
      break
  }
}
