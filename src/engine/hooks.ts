/**
 * 給區域用的 hooks（DESIGN.md §10）。
 */
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import type { BodyId, SectorId } from '../content/schema'
import { SECTOR_IDS } from '../content'
import { anchorStore, type ScreenAnchor } from './anchors'
import { gsap, SCRAMBLE_CHARS, SplitText } from './gsap'
import type { Station } from './layout'
import { prebuild } from './prebuild'
import { charStagger, motion } from './motion'
import { isReduced } from './tier'
import { voyage } from './voyage'

/** <Voyage> 幫每一區包的 context：區域元件不用自己傳 id */
export const SectorContext = createContext<SectorId | null>(null)

export function useSectorId(): SectorId {
  const id = useContext(SectorContext)
  if (!id) throw new Error('useSectorId 要在區域的 Dom／Scene 元件裡用')
  return id
}

/** 區域大標的 id（<section aria-labelledby> 指向它）。每一區的 <h2>（launch 是 <h1>）要掛這個 id */
export const sectorTitleId = (id: SectorId): string => `${id}-title`

/**
 * 這一區的捲動進度與是否為目前區域。
 * - `progress.current`：0–1，每幀更新，不觸發 re-render
 * - `onChange`：每幀（有變時）呼叫，拿來直接改 DOM／驅動 scrub 的 timeline
 * - `active`：是不是目前區域（變了才 re-render）
 */
export function useSectorProgress(
  id: SectorId,
  onChange?: (progress: number) => void,
): { progress: RefObject<number>; active: boolean } {
  const index = SECTOR_IDS.indexOf(id)
  const progress = useRef(voyage.state.sectorProgress[index] ?? 0)
  const cb = useRef(onChange)
  cb.current = onChange
  const [active, setActive] = useState(voyage.state.sectorId === id)

  useEffect(() => {
    const read = () => {
      const p = voyage.state.sectorProgress[index] ?? 0
      if (p === progress.current) return
      progress.current = p
      cb.current?.(p)
    }
    read()
    cb.current?.(progress.current)
    const offFrame = voyage.onFrame(read)
    const sync = () => setActive(voyage.state.sectorId === id)
    sync()
    const offSector = voyage.onSector(sync)
    return () => {
      offFrame()
      offSector()
    }
  }, [id, index])

  return { progress, active }
}

const subscribeStation = (cb: () => void) => voyage.onStation(cb)

/** 目前在場的站（區域 id 或作品星球的 BodyId）；換場中是 null。變了才 re-render */
export function useStation(): Station | null {
  return useSyncExternalStore(subscribeStation, () => voyage.state.station, () => null)
}

/** 某一站是不是在場（預設＝這一區的站） */
export function useStationPresent(key: string): boolean {
  return useSyncExternalStore(subscribeStation, () => voyage.state.station?.key === key, () => false)
}

/**
 * 天體在螢幕上的位置。回傳 ref（每幀由場景更新，自己在 ticker／onChange 裡讀）；
 * 沒有 3D（static tier、還沒載好）時 `.current` 是 null。
 */
export function useBodyAnchor(bodyId: BodyId | 'guide', onChange?: (a: ScreenAnchor | null) => void): RefObject<ScreenAnchor | null> {
  const ref = useRef<ScreenAnchor | null>(null)
  const cb = useRef(onChange)
  cb.current = onChange
  useEffect(() => {
    const tick = () => {
      ref.current = anchorStore.get(bodyId)
      cb.current?.(ref.current)
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [bodyId])
  return ref
}

// ───────────────────────── 進場範本（DESIGN.md §5.5） ─────────────────────────

type Targets = string | Element | Element[] | null | undefined

export interface EnterBeats {
  /** 第 1 拍：HUD 框與玻璃底。框線（`.hud-line`，HudFrame 會畫）用 DrawSVG 描出 */
  frame: (targets: Targets) => void
  /** 第 2 拍：字。kicker＝小標（Scramble）、title＝大標（逐字）、body＝內文（逐塊淡入上移） */
  text: (parts: { kicker?: Targets; title?: Targets; body?: Targets }) => void
  /** 第 3 拍：主視覺（卡片組、數字、素材…），依列表 stagger 出現 */
  visual: (targets: Targets, vars?: gsap.TweenVars) => void
  /** 要自己加東西時用：三拍的起點是 label 'frame'／'text'／'visual' */
  tl: gsap.core.Timeline
}

export interface EnterOptions {
  /** 跟哪一站一起進出場（預設＝這一區自己的站）。作品星球填 BodyId */
  station?: string
  /** 這些值變了就重建 timeline（文字換語言時一定要放 language） */
  deps?: readonly unknown[]
  /**
   * 一開始就當作在場（MW-9：Hero 的靜態 HTML 已經畫在畫面上）。
   * 引擎第一幀才算出目前的站；沒有這個選項時，掛上那一刻會先藏起來、下一幀再進場（字會閃一下）。
   */
  startPresent?: boolean
}

/**
 * 不在場的內容掛這個屬性：看不到（opacity 0）、點不到（engine.css 設 pointer-events: none），
 * 但螢幕閱讀器照樣讀得到、Tab 照樣進得去（MW-10：不用 visibility／display 藏）。
 * Tab 進到不在場的站時，<Voyage> 的 focusin 會把航程跳過去（VoyageRoot.tsx）。
 * 區域自己的進場動畫也請用 opacity，不要用 autoAlpha（會設 visibility: hidden）。
 */
export const ABSENT = 'data-absent'

/**
 * 進出場範本：框 → 字 → 主視覺，每拍跟上一拍重疊 40%；退場整塊一起快退。
 * 區域只填「哪些元素屬於哪一拍」。選擇器的範圍限在 scope 裡。
 *
 *   const scope = useRef<HTMLDivElement>(null)
 *   useEnterTimeline(scope, ({ frame, text, visual }) => {
 *     frame('.js-frame')
 *     text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
 *     visual('.js-card')
 *   }, { deps: [language] })
 *
 * static tier（reduced-motion）：全部直接是最終狀態，不退場。
 * 不在場時只是透明＋點不到（ABSENT），不從無障礙樹拿掉。
 * 回傳目前是不是在場（變了才 re-render）。
 */
export function useEnterTimeline(
  scope: RefObject<HTMLElement | null>,
  build: (beats: EnterBeats) => void,
  options: EnterOptions = {},
): boolean {
  const sectorId = useContext(SectorContext)
  const key = options.station ?? sectorId ?? ''
  const present = useStationPresent(key)
  const buildRef = useRef(build)
  buildRef.current = build
  const deps = options.deps ?? []
  const startPresentOpt = options.startPresent === true

  useEffect(() => {
    const el = scope.current
    if (!el) return
    if (isReduced()) {
      gsap.set(el, { opacity: 1, clearProps: 'transform' })
      return
    }
    let exit: gsap.core.Tween | null = null
    // MW-17：timeline 第一次進場才建（SplitText／fromTo 讀樣式很貴）；一開始不在場的六區不在首屏長任務裡建
    let tl: gsap.core.Timeline | null = null
    let off: (() => void) | null = null
    let cancelPrebuild: (() => void) | null = null
    const { dur } = motion
    // 範圍＝el：build 裡 tl.fromTo('.js-x') 這種字串選擇器限在這一區
    const ctx = gsap.context(() => {}, el)
    const ensure = (): gsap.core.Timeline => {
      if (tl) return tl
      cancelPrebuild?.()
      ctx.add(() => {
        tl = buildTimeline()
      })
      return tl!
    }
    const buildTimeline = (): gsap.core.Timeline => {
      const q = gsap.utils.selector(el)
      const list = (t: Targets): Element[] => (!t ? [] : typeof t === 'string' ? q(t) : Array.isArray(t) ? t : [t])
      const tl = gsap.timeline({ paused: true, defaults: { ease: motion.ease.enter } })
      const { stagger, beatOverlap } = motion
      tl.addLabel('frame', 0)
      tl.addLabel('text', dur.fast * (1 - beatOverlap))
      tl.addLabel('visual', dur.fast * (1 - beatOverlap) + dur.base * (1 - beatOverlap))

      const beats: EnterBeats = {
        tl,
        frame(targets) {
          const els = list(targets)
          if (!els.length) return
          tl.fromTo(els, { opacity: 0 }, { opacity: 1, duration: dur.fast }, 'frame')
          const lines = els.flatMap((e) => Array.from(e.querySelectorAll('.hud-line')))
          if (lines.length) {
            tl.fromTo(lines, { drawSVG: '0%' }, { drawSVG: '100%', duration: dur.fast, stagger: stagger.frame }, 'frame')
          }
          // 框描完後一道光沿外框跑一圈，只跑一次（MW-31）
          const glints = els.flatMap((e) => Array.from(e.querySelectorAll('.hud-frame__glint')))
          if (glints.length) {
            tl.set(glints, { opacity: 1 }, `frame+=${dur.fast}`)
            tl.fromTo(glints, { strokeDashoffset: 10 }, { strokeDashoffset: -100, duration: dur.base, ease: motion.ease.move }, '<')
            tl.set(glints, { opacity: 0 }, '>')
          }
        },
        text({ kicker, title, body }) {
          for (const k of list(kicker)) {
            const final = k.textContent ?? ''
            tl.fromTo(
              k,
              { opacity: 0 },
              { opacity: 1, duration: dur.base, scrambleText: { text: final, chars: SCRAMBLE_CHARS, speed: 0.6 } },
              'text',
            )
          }
          for (const t of list(title)) {
            const split = SplitText.create(t, { type: 'chars,lines', mask: 'lines', aria: 'auto' })
            tl.set(t, { opacity: 1 }, 0)
            tl.fromTo(
              split.chars,
              { yPercent: 110 },
              { yPercent: 0, duration: dur.base, stagger: charStagger(split.chars.length) },
              'text+=0.08',
            )
          }
          const blocks = list(body)
          if (blocks.length) {
            tl.fromTo(
              blocks,
              { opacity: 0, y: 12 },
              { opacity: 1, y: 0, duration: dur.base, stagger: stagger.lines },
              'text+=0.2',
            )
          }
        },
        visual(targets, vars) {
          const els = list(targets)
          if (!els.length) return
          tl.fromTo(
            els,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: dur.slow,
              stagger: (i: number) => Math.min(i, stagger.itemsMax) * stagger.items,
              ...vars,
            },
            'visual',
          )
        },
      }
      buildRef.current(beats)
      return tl
    }

    ctx.add(() => {
      const isPresent = () => voyage.state.station?.key === key
      const enter = () => {
        exit?.kill()
        el.removeAttribute(ABSENT)
        gsap.set(el, { opacity: 1, y: 0 })
        // 一次甩過好幾站：中間的站直接跳到結束狀態，不排隊播；跳站的目的地照樣播進場（MW-31）
        const t = ensure()
        const { velocity, jumping, jumpTo } = voyage.state
        if (jumping ? jumpTo !== key : Math.abs(velocity) > 260) t.progress(1)
        else t.restart()
      }
      const leave = () => {
        const dir = voyage.state.velocity >= 0 ? -1 : 1
        exit?.kill()
        el.setAttribute(ABSENT, '')
        exit = gsap.to(el, {
          opacity: 0,
          y: dir * motion.exitShift,
          duration: dur.fast,
          ease: motion.ease.exit,
          onComplete: () => {
            tl?.pause(0)
          },
        })
      }
      // 初始：不在場就藏起來
      const startPresent = isPresent() || (startPresentOpt && voyage.state.station === null)
      if (startPresent) enter()
      else {
        el.setAttribute(ABSENT, '')
        gsap.set(el, { opacity: 0 })
        // 到站那一刻才建會卡一下（作品區最明顯）：閒著的時候先建好（MW-31）
        // GSAP 每個 tween 第一次播到才讀樣式，所以連第一次播放也先跑掉（看不到，還是透明的）
        cancelPrebuild = prebuild(() => {
          ensure().progress(1, true).pause(0, true)
        })
      }
      let was = startPresent
      off = voyage.onStation(() => {
        const now = isPresent()
        if (now === was) return
        was = now
        if (now) enter()
        else leave()
      })
    })
    return () => {
      off?.()
      cancelPrebuild?.()
      exit?.kill()
      ctx.revert()
      el.removeAttribute(ABSENT)
      gsap.set(el, { clearProps: 'opacity,visibility,transform' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, key, startPresentOpt, ...deps])

  return present
}
