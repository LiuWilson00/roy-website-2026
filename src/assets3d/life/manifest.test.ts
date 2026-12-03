/**
 * MW-20：資產清單（manifest.ts，從實際的 glb 產生）跟設計清單（src/life/catalog.ts）對得起來。
 * glb 本身的規則（大小、Meshopt、材質、clip 只動樞紐…）在 `node tools/blender/check.mjs`；這裡擋的是
 * 「改了 catalog 卻沒重產資產」或「重產資產卻沒更新 manifest」。
 */
import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALL_RESIDENTS, PARTS, RESIDENTS } from '../../life/catalog'
import { LIFE_MANIFEST } from './manifest'

const PUBLIC = join(__dirname, '../../../public')
const nodes = LIFE_MANIFEST.nodes as Record<string, { kind: string; pack: string; tris: number; lod1: number | null; clips: Record<string, number> }>
const parts = LIFE_MANIFEST.parts as Record<string, { slot: string; id: string; tris: number; materials: readonly string[] }>

describe('life 資產清單', () => {
  it('每個有模型的居民都在 manifest 裡：pack、clip 名稱、三角面上限', () => {
    // 資產清單照全部居民（天體暫時沒排上場的在地居民，模型還在 pack 裡）
    const withModel = ALL_RESIDENTS.filter((r) => r.model)
    expect(Object.keys(nodes).sort()).toEqual(withModel.map((r) => r.model!.node).sort())
    for (const r of withModel) {
      const m = nodes[r.model!.node]
      expect(m.kind).toBe(r.kind)
      expect(m.pack).toBe(r.model!.pack)
      expect(Object.keys(m.clips).sort()).toEqual([...r.model!.clips].sort())
      expect(m.tris).toBeLessThanOrEqual(r.model!.maxTris)
      if (m.lod1 != null) expect(m.lod1).toBeLessThanOrEqual(r.model!.maxTris / 5)
      for (const dur of Object.values(m.clips)) expect(dur).toBeGreaterThan(0.2)
    }
  })

  it('會出現在遠景的居民都有 LOD1', () => {
    for (const r of RESIDENTS) if (r.model && r.layers.includes('far')) expect(nodes[r.model.node].lod1, r.kind).not.toBeNull()
  })

  it('12 個零件都在（成對的有 _L／_R），推進器與天線各有自己的 Glow 材質', () => {
    const expected = PARTS.filter((p) => p.node).flatMap((p) => (p.paired ? [`${p.node}_L`, `${p.node}_R`] : [p.node!]))
    expect(Object.keys(parts).sort()).toEqual(expected.sort())
    const glows = Object.entries(parts).flatMap(([name, p]) => p.materials.filter((m) => m.startsWith('Glow')).map((m) => [m, name]))
    expect(new Set(glows.map(([m]) => m)).size).toBe(glows.length)
    for (const [name, p] of Object.entries(parts)) {
      expect(p.tris, name).toBeLessThanOrEqual(900)
      if (p.slot === 'thruster' || p.slot === 'antenna') expect(p.materials.filter((m) => m.startsWith('Glow')), name).toHaveLength(1)
    }
  })

  it('檔案都在、大小在 LIFE.md §3.1 的上限內', () => {
    const limit: Record<string, number> = { ships: 190, creatures: 200, locals: 110, 'iris-parts': 110 } // MW-25 調過（合計仍 ≤ 690）
    for (const [pack, info] of Object.entries(LIFE_MANIFEST.packs)) {
      const size = statSync(join(PUBLIC, info.url)).size / 1024
      expect(size, pack).toBeLessThanOrEqual(limit[pack])
      expect(Math.abs(size - info.sizeKB), `${pack}：manifest 過期了，跑 node tools/blender/check.mjs --manifest`).toBeLessThan(0.11)
    }
    for (const r of RESIDENTS) {
      const path = join(PUBLIC, r.card)
      expect(existsSync(path), r.card).toBe(true)
      expect(statSync(path).size, r.card).toBeLessThanOrEqual(10 * 1024)
    }
  })
})
