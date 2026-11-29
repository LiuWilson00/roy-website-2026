import { describe, expect, it, vi } from 'vitest'
import { createBus } from './bus'
import {
  ALL_UNLOCK_IDS,
  CREATURE_KINDS,
  DEFAULT_APPEARANCE,
  DEFAULT_UNLOCKED,
  EGGS,
  GLOWS,
  NAME_MAX,
  PAINTS,
  PARTS,
  PART_SLOTS,
  PLANET_LOCAL_KINDS,
  RESIDENTS,
} from './catalog'
import { LIFE_STORAGE_KEY, createLifeStore, sanitize, sanitizeName, type StorageLike } from './store'
import { PLANETS, SECTOR_IDS } from '../content'
import type { LifeEvent, UnlockId } from './types'

const memory = (initial?: string): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(LIFE_STORAGE_KEY, initial)
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

const len = (s: string) => [...s].length

describe('life catalog', () => {
  it('居民：kind 不重複、區域合法、台詞與名稱中英都有', () => {
    const kinds = RESIDENTS.map((r) => r.kind)
    expect(new Set(kinds).size).toBe(kinds.length)
    for (const r of RESIDENTS) {
      expect(r.sectors.length, r.kind).toBeGreaterThan(0)
      for (const s of r.sectors) expect(SECTOR_IDS, r.kind).toContain(s)
      expect(r.name.zh && r.name.en && r.blurb.zh && r.blurb.en, r.kind).toBeTruthy()
      expect(len(r.blurb.zh), r.kind).toBeLessThanOrEqual(30)
      for (const line of r.lines ?? []) {
        expect(line.en, r.kind).toBeTruthy()
        expect(len(line.zh), `${r.kind}: ${line.zh}`).toBeLessThanOrEqual(20)
      }
      expect(r.card).toBe(`/models/life/cards/${r.kind}.webp`)
      // 降級只會變少
      expect(r.count.high).toBeGreaterThanOrEqual(r.count.mid)
      expect(r.count.mid).toBeGreaterThanOrEqual(r.count.low)
      // near 層是事件，不放 far 專用的東西；不能點的不該有台詞
      if (!r.pokeable) expect(r.lines, r.kind).toBeUndefined()
    }
  })

  it('每顆作品星球剛好一種在地居民；每個區域至少一種居民', () => {
    const locals = RESIDENTS.filter((r) => r.group === 'local')
    for (const planet of PLANETS) {
      expect(locals.filter((r) => r.body === planet.body).map((r) => r.kind), planet.body).toHaveLength(1)
    }
    expect(PLANET_LOCAL_KINDS).toHaveLength(PLANETS.length)
    for (const kind of PLANET_LOCAL_KINDS) {
      expect(PLANETS.map((p) => p.body)).toContain(RESIDENTS.find((r) => r.kind === kind)?.body)
    }
    for (const sector of SECTOR_IDS) {
      expect(RESIDENTS.some((r) => r.sectors.includes(sector)), sector).toBe(true)
    }
    expect(RESIDENTS.filter((r) => r.group === 'creature').map((r) => r.kind).sort()).toEqual([...CREATURE_KINDS].sort())
  })

  it('同一個 pack 裡的節點名稱不重複，clip 以節點名稱開頭', () => {
    const seen = new Set<string>()
    for (const r of RESIDENTS) {
      if (!r.model) continue
      const key = `${r.model.pack}/${r.model.node}`
      expect(seen.has(key), key).toBe(false)
      seen.add(key)
      for (const clip of r.model.clips) expect(clip.startsWith(`${r.model.node}.`), clip).toBe(true)
    }
  })

  it('彩蛋 8–15 個、id 不重複、提示不洩漏答案的字數上限、IRIS 台詞 ≤ 24 字', () => {
    expect(EGGS.length).toBeGreaterThanOrEqual(8)
    expect(EGGS.length).toBeLessThanOrEqual(15)
    expect(new Set(EGGS.map((e) => e.id)).size).toBe(EGGS.length)
    for (const egg of EGGS) {
      expect(len(egg.line.zh), egg.id).toBeLessThanOrEqual(24)
      expect(egg.name.en && egg.hint.en && egg.found.en && egg.line.en, egg.id).toBeTruthy()
      for (const id of egg.unlocks) expect(ALL_UNLOCK_IDS, `${egg.id} → ${id}`).toContain(id)
    }
  })

  it('每個鎖住的零件／塗裝／尾跡都有彩蛋會解鎖它，而且兩邊寫的一致', () => {
    const locked: { id: UnlockId; by: string }[] = [
      ...PAINTS.filter((p) => p.unlockedBy).map((p) => ({ id: `paint:${p.id}` as UnlockId, by: p.unlockedBy! })),
      ...GLOWS.filter((g) => g.unlockedBy).map((g) => ({ id: `trail:${g.id}` as UnlockId, by: g.unlockedBy! })),
      ...PARTS.filter((p) => p.unlockedBy).map((p) => ({ id: `${p.slot}:${p.id}` as UnlockId, by: p.unlockedBy! })),
    ]
    expect(locked.length).toBeGreaterThan(0)
    for (const { id, by } of locked) {
      expect(DEFAULT_UNLOCKED, id).not.toContain(id)
      if (by === 'all-eggs') continue
      expect(EGGS.find((e) => e.id === by)?.unlocks, `${id} ← ${by}`).toContain(id)
    }
    // 反過來：彩蛋解鎖的東西，那個東西也說是這個彩蛋解的
    for (const egg of EGGS) {
      for (const id of egg.unlocks) expect(locked.find((l) => l.id === id)?.by, id).toBe(egg.id)
    }
  })

  it('每個槽都有預設零件，預設外觀用的都是一開始就有的東西', () => {
    for (const slot of PART_SLOTS) {
      expect(DEFAULT_UNLOCKED).toContain(`${slot}:${DEFAULT_APPEARANCE.parts[slot]}`)
      expect(PARTS.filter((p) => p.slot === slot).length).toBeGreaterThanOrEqual(3)
    }
    expect(DEFAULT_UNLOCKED).toContain(`paint:${DEFAULT_APPEARANCE.paint}`)
    expect(DEFAULT_UNLOCKED).toContain(`trail:${DEFAULT_APPEARANCE.trail}`)
    for (const p of PARTS.filter((x) => x.node)) expect(p.node).toBe(`Part_${p.slot}_${p.id}`)
  })
})

describe('life bus', () => {
  it('依型別派送、可取消、聽的人丟錯不影響別人', () => {
    const bus = createBus()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const pokes: string[] = []
    const all: LifeEvent[] = []
    bus.on('resident:poke', () => {
      throw new Error('boom')
    })
    const off = bus.on('resident:poke', (e) => pokes.push(`${e.kind}×${e.count}`))
    bus.onAny((e) => all.push(e))
    bus.emit({ type: 'resident:poke', kind: 'whale', count: 1 })
    bus.emit({ type: 'hangar:open' })
    off()
    bus.emit({ type: 'resident:poke', kind: 'pip', count: 2 })
    expect(pokes).toEqual(['whale×1'])
    expect(all.map((e) => e.type)).toEqual(['resident:poke', 'hangar:open', 'resident:poke'])
    expect(warn).toHaveBeenCalledTimes(2)
    warn.mockRestore()
  })
})

describe('life store', () => {
  it('壞資料、舊版、null 都回到預設', () => {
    const base = sanitize(null)
    expect(base.appearance).toEqual(DEFAULT_APPEARANCE)
    expect(base.progress.unlocked).toEqual(ALL_UNLOCK_IDS.filter((id) => DEFAULT_UNLOCKED.includes(id)))
    expect(sanitize({ v: 0, appearance: { paint: 'midnight' } })).toEqual(base)
    expect(sanitize('nope')).toEqual(base)
    expect(createLifeStore(memory('{not json')).get()).toEqual(base)
    expect(createLifeStore(null).get()).toEqual(base)
  })

  it('存檔裡用了還沒解鎖的東西：那一欄回預設，其他保留', () => {
    const state = sanitize({
      v: 1,
      appearance: { name: '  小 鐵  ', paint: 'gold', glow: 'amber', trail: 'rainbow', parts: { wing: 'delta', charm: 'crown', antenna: 'nope' } },
      progress: { unlocked: ['paint:gold', 'bogus'], eggs: { konami: 'x', dizzy: 5 }, met: { whale: 9, dragon: 1 } },
    })
    expect(state.appearance).toEqual({
      name: '小 鐵',
      paint: 'gold',
      glow: 'amber',
      trail: 'cyan',
      parts: { thruster: 'std', antenna: 'std', wing: 'delta', charm: 'none' },
    })
    expect(state.progress.eggs).toEqual({ dizzy: 5 })
    expect(state.progress.met).toEqual({ whale: 9 })
    expect(state.progress.unlocked).toContain('paint:gold')
    expect(state.progress.unlocked).not.toContain('bogus')
  })

  it('名字：去標籤與控制字元、最多 12 字、空的回 IRIS', () => {
    expect(sanitizeName('<b>ROY</b>')).toBe('bROY/b')
    expect(sanitizeName('\u0000 \n ')).toBe('IRIS')
    expect(len(sanitizeName('一二三四五六七八九十一二三四'))).toBe(NAME_MAX)
    expect(sanitizeName('🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀')).toBe('🚀'.repeat(NAME_MAX))
    expect(sanitizeName(42)).toBe('IRIS')
  })

  it('setAppearance：存檔、通知、發 iris:change；鎖住的選項被忽略', () => {
    const storage = memory()
    const bus = createBus()
    const events: LifeEvent[] = []
    bus.onAny((e) => events.push(e))
    const store = createLifeStore(storage, bus)
    const seen = vi.fn()
    store.subscribe(seen)
    const before = store.get()

    const next = store.setAppearance({ paint: 'midnight', parts: { wing: 'delta' } })
    expect(next.paint).toBe('midnight')
    expect(next.parts).toEqual({ thruster: 'std', antenna: 'std', wing: 'delta', charm: 'none' })
    expect(store.get()).not.toBe(before)
    expect(seen).toHaveBeenCalledTimes(1)
    expect(events).toEqual([{ type: 'iris:change', appearance: next }])
    expect(JSON.parse(storage.data.get(LIFE_STORAGE_KEY)!).appearance.paint).toBe('midnight')

    // 鎖住的：整個 patch 只有它 → 什麼都沒變、不通知
    expect(store.setAppearance({ paint: 'gold', trail: 'rainbow', parts: { charm: 'crown' } })).toBe(next)
    expect(seen).toHaveBeenCalledTimes(1)
    // 混在一起：合法的那欄照改，鎖住的維持原值（不是退回預設）
    expect(store.setAppearance({ paint: 'gold', glow: 'amber' })).toMatchObject({ paint: 'midnight', glow: 'amber' })
    // 沒給 name 就不動 name
    expect(store.setAppearance({ name: '  Nova ' }).name).toBe('Nova')
    expect(store.setAppearance({ glow: 'ice' }).name).toBe('Nova')

    // 重新載入讀得回來
    expect(createLifeStore(storage, createBus()).get().appearance).toEqual(store.get().appearance)
    expect(store.resetAppearance()).toEqual(DEFAULT_APPEARANCE)
  })

  it('findEgg：只算第一次、解鎖獎勵、發 egg:found；全部找齊多給船長冠', () => {
    const bus = createBus()
    const found: LifeEvent[] = []
    bus.on('egg:found', (e) => found.push(e))
    const store = createLifeStore(memory(), bus, () => 1234)

    expect(store.isUnlocked('trail:rainbow')).toBe(false)
    expect(store.findEgg('konami')).toBe(true)
    expect(store.findEgg('konami')).toBe(false)
    expect(store.hasEgg('konami')).toBe(true)
    expect(store.get().progress.eggs.konami).toBe(1234)
    expect(store.isUnlocked('trail:rainbow')).toBe(true)
    expect(found).toEqual([{ type: 'egg:found', egg: 'konami', unlocks: ['trail:rainbow'] }])
    expect(store.setAppearance({ trail: 'rainbow' }).trail).toBe('rainbow')

    for (const egg of EGGS) store.findEgg(egg.id)
    expect(store.isUnlocked('charm:crown')).toBe(true)
    expect(found).toHaveLength(EGGS.length)
    expect(store.get().progress.unlocked).toEqual([...ALL_UNLOCK_IDS])

    // 重新開始：進度清掉，用到的鎖住項目回預設
    store.resetProgress()
    expect(store.get().progress.eggs).toEqual({})
    expect(store.get().appearance.trail).toBe('cyan')
    expect(store.isUnlocked('charm:crown')).toBe(false)
  })

  it('meet：第一次回 true', () => {
    const store = createLifeStore(memory(), createBus(), () => 7)
    expect(store.meet('whale')).toBe(true)
    expect(store.meet('whale')).toBe(false)
    expect(store.get().progress.met).toEqual({ whale: 7 })
  })
})
