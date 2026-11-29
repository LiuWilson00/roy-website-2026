import { describe, expect, it } from 'vitest'
import { archiveProjects, featuredProjects } from '../content/full'
import { edgePath, node, validateArch } from './arch'
import { archSpecs } from './archSpecs'
import { glyphKindOf } from './glyphKinds'

describe('illustrations', () => {
  it('有 architecture 描述的 featured 專案都有架構圖，而且 spec 合法', () => {
    for (const p of featuredProjects) {
      if (!p.story?.architecture) continue
      const spec = archSpecs[p.slug]
      expect(spec, p.slug).toBeDefined()
      expect(validateArch(spec), p.slug).toEqual([])
      expect(spec.nodes.some((n) => n.tone === 'mine'), `${p.slug} 要標出我負責的部分`).toBe(true)
    }
  })

  it('架構圖的 spec 都對得到專案', () => {
    for (const slug of Object.keys(archSpecs)) {
      expect(featuredProjects.some((p) => p.slug === slug), slug).toBe(true)
    }
  })

  it('edgePath：上下排畫垂直線、左右排畫水平線', () => {
    const a = node('a', 0, 0, 200, 100, 'A')
    const below = node('b', 100, 300, 200, 100, 'B')
    const right = node('c', 400, 20, 200, 100, 'C')
    expect(edgePath(a, below)).toMatchObject({ d: 'M150 100L150 300', vertical: true, angle: 90 })
    expect(edgePath(a, right)).toMatchObject({ d: 'M200 60L400 60', vertical: false, angle: 0 })
    const far = edgePath(a, node('d', 600, 600, 100, 100, 'D'))
    expect(far.ax).toBeGreaterThanOrEqual(600)
    expect(far.ay).toBeGreaterThanOrEqual(600)
  })

  it('每個 archive 專案都分得到一種小插圖；博弈類不會用到截圖', () => {
    for (const p of archiveProjects) {
      expect(glyphKindOf(p)).toBeTruthy()
    }
    expect(glyphKindOf({ slug: 'game-center', category: 'igaming' })).toBe('lobby')
    expect(glyphKindOf({ slug: 'unknown', category: 'platform' })).toBe('nodes')
  })
})
