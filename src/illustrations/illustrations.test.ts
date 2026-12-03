import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { archiveProjects, featuredProjects } from '../content/full'
import { HIDDEN_PROJECT_SLUGS } from '../content/projects'
import resume from '../data/resume.json'
import { edgePath, node, validateArch } from './arch'
import { archSpecs } from './archSpecs'
import BeltIllustration, { beltArts } from './belt'
import { BELT_ILLUSTRATED, hasBeltIllustration } from './belt/slugs'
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
      // 暫時隱藏的作品（HIDDEN_PROJECT_SLUGS）保留架構圖，還原時直接用
      expect(featuredProjects.some((p) => p.slug === slug) || HIDDEN_PROJECT_SLUGS.includes(slug), slug).toBe(true)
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

  it('後備線框：沒有專屬插圖的專案依類型分得到一種', () => {
    for (const p of archiveProjects) {
      expect(glyphKindOf(p)).toBeTruthy()
    }
    expect(glyphKindOf({ slug: 'game-center', category: 'igaming' })).toBe('lobby')
    expect(glyphKindOf({ slug: 'unknown', category: 'platform' })).toBe('nodes')
  })
})

const draw = (slug: string, lang: 'zh' | 'en') =>
  renderToStaticMarkup(createElement(BeltIllustration, { slug, fallback: 'nodes', accent: '#3DE8FF', lang, label: slug }))

/** 插圖裡的文字（<text> 的內容） */
const textsOf = (svg: string) => Array.from(svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g), (m) => m[1])

describe('小行星帶的專屬插圖（MW-15）', () => {
  it('每個 archive 專案都有自己的一張，清單裡沒有多的', () => {
    for (const p of archiveProjects) {
      expect(hasBeltIllustration(p.slug), `${p.slug} 還沒有專屬插圖`).toBe(true)
    }
    const slugs = archiveProjects.map((p) => p.slug)
    for (const slug of BELT_ILLUSTRATED) {
      expect(slugs, `${slug} 不是 archive 專案`).toContain(slug)
    }
    expect(Object.keys(beltArts).sort()).toEqual([...BELT_ILLUSTRATED].sort())
  })

  it('每張都畫得出來、彼此不同、照 step 分組（可描線）、有循環動畫', () => {
    const seen = new Map<string, string>()
    for (const slug of BELT_ILLUSTRATED) {
      const svg = draw(slug, 'zh')
      expect(svg, slug).toContain('viewBox="0 0 320 200"')
      for (const step of [2, 3, 5]) {
        expect(svg, `${slug} 少了 step ${step}`).toContain(`data-step="${step}"`)
      }
      expect(svg, `${slug} 沒有資料流或脈動`).toMatch(/bp-flow|bp-pulse/)
      expect(svg, `${slug} 不能有 NaN`).not.toContain('NaN')
      const body = svg.replace(/id="[^"]*"|url\(#[^)]*\)/g, '')
      expect(seen.get(body), `${slug} 跟別張一樣`).toBeUndefined()
      seen.set(body, slug)
    }
    expect(draw('unknown-project', 'zh')).toContain('data-step="3"')
  })

  it('中英文都有字（有文字的那幾張會跟著語言換）', () => {
    expect(textsOf(draw('hr', 'zh'))).toContain('主管')
    expect(textsOf(draw('hr', 'en'))).toContain('MANAGER')
  })

  it('匿名（博弈類）的插圖不出現品牌、遊戲名稱或下注字樣', () => {
    const banned = /bet|odds|casino|lottery|slot|poker|jackpot|wager|btc|eth|usdt|投注|下注|賠率|彩票|開獎|博弈|賭|餘額|會員|\$|￥|元/i
    const anonymous = archiveProjects.filter((p) => p.disclosure === 'anonymous')
    expect(anonymous.length).toBeGreaterThan(0)
    for (const p of anonymous) {
      for (const lang of ['zh', 'en'] as const) {
        for (const text of textsOf(draw(p.slug, lang))) {
          expect(text, `${p.slug}（${lang}）`).not.toMatch(banned)
          expect(text.toLowerCase(), `${p.slug}（${lang}）不能出現專案名稱`).not.toContain(p.title[lang].toLowerCase())
        }
      }
    }
  })
})

describe('舊縮圖清理（MW-15）', () => {
  it('resume.json 不再指向 public/images/portfolio，有填的縮圖檔案都在', () => {
    expect(existsSync('public/images/portfolio')).toBe(false)
    for (const p of resume.portfolio as { id: string; thumbnail?: string }[]) {
      if (!p.thumbnail) continue
      expect(p.thumbnail, p.id).not.toContain('/images/portfolio/')
      expect(existsSync(`public${p.thumbnail}`), `${p.id}: ${p.thumbnail}`).toBe(true)
    }
  })
})
