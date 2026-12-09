import { describe, expect, it } from 'vitest'
import { createBus } from '../bus'
import { DEFAULT_APPEARANCE } from '../catalog'
import { createLifeStore } from '../store'
import {
  KONAMI,
  burstCounter,
  createQueue,
  eggOfEvent,
  hasAllCreatures,
  hasAllLocals,
  hourOverride,
  isNight,
  konamiDetector,
  nameIs,
  tapCounter,
  voyageTracker,
} from './detectors'

const feed = (d: (k: string) => boolean, keys: readonly string[]) => keys.map(d)

describe('konami', () => {
  it('completes on the exact sequence only at the last key', () => {
    const r = feed(konamiDetector(), KONAMI)
    expect(r.slice(0, -1).every((x) => !x)).toBe(true)
    expect(r[r.length - 1]).toBe(true)
  })
  it('accepts upper-case B A and an extra leading ↑', () => {
    const r = feed(konamiDetector(), ['ArrowUp', ...KONAMI.slice(0, 8), 'B', 'A'])
    expect(r[r.length - 1]).toBe(true)
  })
  it('resets after a wrong key', () => {
    const d = konamiDetector()
    feed(d, KONAMI.slice(0, 5))
    expect(d('x')).toBe(false)
    expect(feed(d, KONAMI.slice(5)).some(Boolean)).toBe(false)
    expect(feed(d, KONAMI).pop()).toBe(true)
  })
  it('a stray ↑ in the middle restarts at 1', () => {
    const d = konamiDetector()
    feed(d, ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowUp'])
    expect(feed(d, KONAMI.slice(1)).pop()).toBe(true)
  })
})

describe('tap / burst counters', () => {
  it('7 taps within 2 s', () => {
    const t = tapCounter(7, 2000)
    const r = [0, 200, 400, 600, 800, 1000, 1200].map(t)
    expect(r.slice(0, 6).every((x) => !x)).toBe(true)
    expect(r[6]).toBe(true)
  })
  it('slow taps never complete', () => {
    const t = tapCounter(7, 2000)
    expect([0, 400, 800, 1200, 1600, 2000, 2400, 2800].map(t).some(Boolean)).toBe(false)
  })
  it('3 hits within 4 s; window restarts after expiry', () => {
    const b = burstCounter(3, 4000)
    expect([0, 1000].map(b.hit)).toEqual([false, false])
    expect(b.hit(5000)).toBe(false) // 視窗過了，重算
    expect(b.hit(5500)).toBe(false)
    expect(b.hit(6000)).toBe(true)
  })
})

describe('event → egg', () => {
  const look = (name: string) => ({ ...DEFAULT_APPEARANCE, name })
  it('maps the thresholds from LIFE.md §5.1', () => {
    expect(eggOfEvent({ type: 'hangar:spin', turns: 2.9 })).toBe(null)
    expect(eggOfEvent({ type: 'hangar:spin', turns: 3 })).toBe('dizzy')
    expect(eggOfEvent({ type: 'body:knock', body: 'planet-ghost', count: 6 })).toBe(null)
    expect(eggOfEvent({ type: 'body:knock', body: 'planet-ghost', count: 7 })).toBe('planet-knock')
    expect(eggOfEvent({ type: 'body:knock', body: 'nebula', count: 9 })).toBe(null)
    // MW-24：母星也算（目前這一站的作品星球被鎖定環蓋住，實際敲得到的是母星）
    expect(eggOfEvent({ type: 'body:knock', body: 'homeworld', count: 7 })).toBe('planet-knock')
    expect(eggOfEvent({ type: 'body:knock', body: 'signal-station', count: 7 })).toBe(null)
    expect(eggOfEvent({ type: 'resident:hold', kind: 'whale', ms: 3000 })).toBe('whale-song')
    expect(eggOfEvent({ type: 'resident:hold', kind: 'jelly', ms: 9000 })).toBe(null)
    expect(eggOfEvent({ type: 'encounter:end', encounter: 'flash', kind: 'scout', answered: true })).toBe('wave-back')
    expect(eggOfEvent({ type: 'encounter:end', encounter: 'flash', kind: 'scout', answered: false })).toBe(null)
    expect(eggOfEvent({ type: 'encounter:end', encounter: 'overtake', kind: 'scout', answered: true })).toBe(null)
    expect(eggOfEvent({ type: 'pip:follow', stations: 2 })).toBe(null)
    expect(eggOfEvent({ type: 'pip:follow', stations: 3 })).toBe('pip-friend')
    expect(eggOfEvent({ type: 'iris:wake', sleptMs: 39999 })).toBe(null)
    expect(eggOfEvent({ type: 'iris:wake', sleptMs: 40000 })).toBe('lullaby')
    expect(eggOfEvent({ type: 'iris:change', appearance: look('roy') })).toBe('captain-name')
    expect(eggOfEvent({ type: 'iris:change', appearance: look(' Sudo ') })).toBe('console')
    expect(eggOfEvent({ type: 'iris:change', appearance: look('ROYAL') })).toBe(null)
  })
  it('nameIs is case-insensitive', () => {
    expect(nameIs('rOy', 'ROY')).toBe(true)
    expect(nameIs('ROY2', 'ROY')).toBe(false)
  })
})

describe('night sky', () => {
  it('00:00–04:59 only', () => {
    expect([0, 1, 4].every(isNight)).toBe(true)
    expect([5, 12, 23].some(isNight)).toBe(false)
  })
  it('?life-hour override', () => {
    expect(hourOverride('?life-hour=2')).toBe(2)
    expect(hourOverride('?life-hour=24')).toBe(null)
    expect(hourOverride('?life-hour=x')).toBe(null)
    expect(hourOverride('')).toBe(null)
  })
})

describe('full voyage', () => {
  it('needs every station and to end on the last one', () => {
    const v = voyageTracker()
    expect(v.visit(0, 4)).toBe(false)
    expect(v.visit(3, 4)).toBe(false) // 跳到最後但中間沒看過
    expect(v.visit(1, 4)).toBe(false)
    expect(v.visit(2, 4)).toBe(false)
    expect(v.visit(3, 4)).toBe(true)
    expect(v.count()).toBe(4)
  })
})

describe('collections', () => {
  it('all creatures / all planet locals', () => {
    const t = 1
    expect(hasAllCreatures({ whale: t, jelly: t, plankton: t })).toBe(false)
    expect(hasAllCreatures({ whale: t, jelly: t, plankton: t, pip: t })).toBe(true)
    const locals = {
      'survey-drone': t,
      'sync-shuttle': t,
      wisp: t,
      'lantern-ferry': t,
      'ring-butler': t,
      'ledger-freighter': t,
      'exhibit-buoy': t,
    }
    expect(hasAllLocals(locals)).toBe(false)
    // MW-30：九顆星球，少了 Window Seat 的座艙燈還不算集滿
    expect(hasAllLocals({ ...locals, 'link-courier': t, 'pad-tug': t })).toBe(false)
    expect(hasAllLocals({ ...locals, 'link-courier': t, 'seat-lantern': t, 'pad-tug': t })).toBe(true)
  })
  it('store: findEgg unlocks the reward once and emits egg:found', () => {
    const bus = createBus()
    const found: string[] = []
    bus.on('egg:found', (e) => found.push(e.egg))
    const store = createLifeStore(null, bus)
    expect(store.isUnlocked('trail:rainbow')).toBe(false)
    expect(store.findEgg('konami')).toBe(true)
    expect(store.findEgg('konami')).toBe(false)
    expect(store.isUnlocked('trail:rainbow')).toBe(true)
    expect(found).toEqual(['konami'])
  })
})

describe('queue', () => {
  it('reports when the first item arrives and advances in order', () => {
    const q = createQueue<string>()
    expect(q.push('a')).toBe(true)
    expect(q.push('b')).toBe(false)
    expect(q.peek()).toBe('a')
    expect(q.shift()).toBe('b')
    expect(q.shift()).toBe(undefined)
    expect(q.size()).toBe(0)
  })
})
