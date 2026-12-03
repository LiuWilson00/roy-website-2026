/**
 * 居民的互動（LIFE.md §2.7）：hover、點／輕觸、G 鍵（打招呼）、停留 3 秒、連點天體。
 * 不用 3D raycast：居民每幀已經投影到螢幕，直接比螢幕距離——命中區至少 44×44px，
 * 而且指標在面板、按鈕、連結上時居民不反應（看事件的 target）。
 * 這裡只「發」事件（bus），不記進度。
 */
import { isOnStage } from '../../content/voyage'
import { anchorStore, BODY_ANCHORS, guide, voyage } from '../../engine'
import { life } from '../bus'
import { getResident } from '../catalog'
import { bridge } from '../residents/bridge'
import type { BodyId, ResidentKind } from '../types'
import type { Actor, Ctx, System } from './world'

/**
 * 指標在這些東西上時，居民不可以反應（面板是 GlassPanel 的 .glass）。
 * 例外：作品星球的鎖定環（.works-lock）是一顆蓋住整顆星球的按鈕——居民飄到星球前面時要點得到，敲星球（body:knock）也要聽得到。
 */
const UI = 'a, button:not(.works-lock), input, textarea, select, .glass, [data-panel], .glass-panel, .case-overlay, [role="dialog"]'
/** 觸控的最小命中半徑（px）：44×44 */
const MIN_HIT = 22
/** 可以被敲的天體（只算場上的；暫時隱藏的作品星球不畫，也敲不到） */
const KNOCKABLE = (Object.keys(BODY_ANCHORS) as BodyId[]).filter(
  (id) => (id.startsWith('planet-') || id === 'homeworld' || id === 'signal-station') && isOnStage(id),
)

export interface Interaction {
  pointer: Ctx['pointer']
  update(ctx: Ctx): void
  dispose(): void
}

export function createInteraction(systems: Set<System>): Interaction {
  const pointer = { x: 0, y: 0, active: false, speed: 0 }
  const raw = { has: false, down: false, touch: false, overUi: false, lastT: 0 }
  let ctx: Ctx | null = null
  let hover: Actor | null = null
  let hoverSys: System | null = null
  let hoverSince = 0
  let holdNext = 3000
  let nearest: Actor | null = null
  let nearestSys: System | null = null
  let focus: readonly [number, number, number] | null = null
  const seen = new Set<ResidentKind>()
  let pokeKind: ResidentKind | null = null
  let pokeCount = 0
  const knock = { body: null as BodyId | null, count: 0, at: 0 }
  const hit = { actor: null as Actor | null, sys: null as System | null }

  const overUi = (target: EventTarget | null) => target instanceof Element && !!target.closest(UI)

  /** 螢幕上 (x, y) 那一點是哪個居民（沒有回 false） */
  function pick(x: number, y: number): boolean {
    let best = 1
    hit.actor = null
    hit.sys = null
    for (const sys of systems) {
      for (const a of sys.actors) {
        if (!a.pokeable || !a.onScreen || a.vis < 0.5) continue
        const k = Math.hypot(x - a.sx, y - a.sy) / Math.max(MIN_HIT, a.sr)
        if (k < best) {
          best = k
          hit.actor = a
          hit.sys = sys
        }
      }
    }
    return !!hit.actor
  }

  function poke(a: Actor, sys: System, x: number, y: number) {
    if (!ctx) return
    a.pokeT = ctx.t
    pokeCount = a.kind === pokeKind ? pokeCount + 1 : 1
    pokeKind = a.kind
    life.emit({ type: 'resident:poke', kind: a.kind, count: pokeCount })
    bridge.spark(x, y)
    // 到站後 2.5 秒內不出台詞
    const lines = getResident(a.kind).lines
    if (lines?.length && ctx.sinceArrive > 2.5) bridge.say(a.kind, lines[Math.floor(Math.random() * lines.length)], a, guide.state.muted, !!guide.state.line)
    sys.onPoke?.(a, ctx)
  }

  /** 連點同一顆天體（每下間隔 < 1.5 秒）。只是旁聽：不影響點星球原本的行為 */
  function knockAt(x: number, y: number) {
    let body: BodyId | null = null
    let size = Infinity
    for (const id of KNOCKABLE) {
      const a = anchorStore.get(id)
      if (a?.visible && a.r < size && Math.hypot(x - a.x, y - a.y) < a.r) {
        body = id
        size = a.r
      }
    }
    if (!body) return
    const now = performance.now()
    knock.count = knock.body === body && now - knock.at < 1500 ? knock.count + 1 : 1
    knock.body = body
    knock.at = now
    life.emit({ type: 'body:knock', body, count: knock.count })
    // 敲到第 3 下起，這顆星球附近的在地居民轉過來看（用被點到的反應，但不算打招呼；MW-24）
    const at = anchorStore.get(body)
    if (ctx && at && knock.count >= 3)
      for (const sys of systems) for (const a of sys.actors) if (a.onScreen && a.pokeable && Math.hypot(a.sx - at.x, a.sy - at.y) < at.r * 2.4) a.pokeT = ctx.t
  }

  const onMove = (e: PointerEvent) => {
    const now = performance.now()
    const dt = Math.max(1, now - raw.lastT) / 1000
    if (raw.has) pointer.speed = Math.max(pointer.speed, Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) / dt)
    raw.lastT = now
    raw.has = true
    raw.touch = e.pointerType !== 'mouse'
    raw.overUi = overUi(e.target)
    pointer.x = e.clientX
    pointer.y = e.clientY
  }
  const onDown = (e: PointerEvent) => {
    raw.down = true
    onMove(e)
    pointer.speed = 0
  }
  const onUp = () => {
    raw.down = false
  }
  const onClick = (e: MouseEvent) => {
    if (!ctx || ctx.fade < 0.5 || overUi(e.target)) return
    // 連敲同一顆天體的途中（已敲兩下、1.5 秒內、還點在它身上）：優先算敲門——螢游群會追著游標聚過來，不然敲到第 3 下就被牠們接走（MW-24）
    // 已經連敲兩下以上才優先（只點過一下星球、接著去點居民的人不受影響）
    const k = knock.body && knock.count >= 2 && performance.now() - knock.at < 1500 ? anchorStore.get(knock.body) : null
    if (k?.visible && Math.hypot(e.clientX - k.x, e.clientY - k.y) < k.r && !(e.target instanceof Element && e.target.closest('.works-lock'))) knockAt(e.clientX, e.clientY)
    else if (pick(e.clientX, e.clientY) && hit.actor && hit.sys) {
      // 居民飄在星球前面時，底下是星球的鎖定環（會開 case study）：點到居民就由居民收下，不往下傳
      e.stopPropagation()
      poke(hit.actor, hit.sys, e.clientX, e.clientY)
    } else knockAt(e.clientX, e.clientY)
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onDown, { passive: true })
  window.addEventListener('pointerup', onUp, { passive: true })
  window.addEventListener('pointercancel', onUp, { passive: true })
  // capture：要搶在星球的鎖定環與 R3F（都掛在 #root 上）之前
  window.addEventListener('click', onClick, true)

  // G 鍵／打招呼鈕：對離畫面中心最近的可點居民做同一件事
  bridge.greet = () => {
    if (!nearest || !nearestSys || !ctx || ctx.fade < 0.5) return false
    poke(nearest, nearestSys, nearest.sx, nearest.sy)
    return true
  }

  function setFocus(a: Actor | null) {
    if (focus && guide.state.focus === focus) guide.focus(null)
    focus = a ? [a.pos.x, a.pos.y, a.pos.z] : null
    // IRIS 轉頭看牠（別人正在用 focus 就不搶）
    if (focus && guide.state.focus == null) guide.focus(focus)
  }

  return {
    pointer,
    update(c: Ctx) {
      ctx = c
      // 觸控沒有 hover：手指按著的時候才算
      pointer.active = raw.has && !raw.overUi && (!raw.touch || raw.down) && c.fade > 0.5 && !voyage.state.locked
      pointer.speed *= Math.exp(-c.dt * 8)

      // resident:seen：第一次進到看得清楚的距離（每種每個 session 一次）
      let best: Actor | null = null
      let bestSys: System | null = null
      let bestD = Infinity
      for (const sys of systems) {
        for (const a of sys.actors) {
          if (!a.onScreen || a.vis < 0.6) continue
          if (!seen.has(a.kind) && a.sr > (a.layer === 'far' ? 3 : 6)) {
            seen.add(a.kind)
            life.emit({ type: 'resident:seen', kind: a.kind })
          }
          if (!a.pokeable) continue
          const d = a.priority ? -1 : Math.hypot(a.sx - c.width / 2, a.sy - c.height / 2)
          if (d < bestD && a.sx > 0 && a.sx < c.width && a.sy > 0 && a.sy < c.height) {
            bestD = d
            best = a
            bestSys = sys
          }
        }
      }
      nearest = best
      nearestSys = bestSys
      bridge.setNearest(best)

      // hover：同時只有一個鎖定框
      const over = pointer.active && pick(pointer.x, pointer.y) ? hit.actor : null
      const now = performance.now()
      if (over !== hover) {
        hover = over
        hoverSys = over ? hit.sys : null
        hoverSince = now
        holdNext = 3000
        bridge.setHover(over)
        setFocus(over)
      } else if (hover && hoverSys && now - hoverSince >= holdNext) {
        // 停留／長按滿 3 秒，之後每秒再發一次
        life.emit({ type: 'resident:hold', kind: hover.kind, ms: holdNext })
        hoverSys.onHold?.(hover, holdNext, c)
        holdNext += 1000
      }
    },
    dispose() {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('click', onClick, true)
      setFocus(null)
      bridge.reset()
    },
  }
}
