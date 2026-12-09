/**
 * MW-5 內容守門：schema 檢查沒有 error、經歷 id 對得上、博弈類匿名，
 * 以及網站上不能出現的字（客戶名、夥伴組織、內部網址、Ghost 不對外講的模組代號／供應商）。
 */
import { describe, expect, it } from 'vitest'
import { coreValues, experience, site, skills, validateContent } from '../index'
import { PLANETS } from '../index'
import * as lite from '../catalog'
import { featuredProjects, media, projects } from '../full'
import { planetsOf, summarize } from '../summary'

const allText = JSON.stringify({ projects, site, experience, skills, coreValues })
const ghostText = JSON.stringify(projects.find((p) => p.slug === 'ghost'))

describe('content (MW-5)', () => {
  it('passes schema validation without errors', () => {
    const errors = validateContent(projects, media).filter((i) => i.level === 'error')
    expect(errors).toEqual([])
  })

  it('has nine featured projects, each with a distinct body and a case study', () => {
    expect(featuredProjects).toHaveLength(9)
    expect(new Set(featuredProjects.map((p) => p.body)).size).toBe(9)
    for (const p of featuredProjects) expect(p.story?.approach.length).toBeGreaterThanOrEqual(2)
  })

  it('MW-30: window-seat is a featured planet with a full bilingual case study', () => {
    const p = projects.find((x) => x.slug === 'window-seat')
    expect(p?.tier).toBe('featured')
    expect(p?.body).toBe('planet-window-seat')
    expect(p?.accent).toMatch(/^#[0-9A-F]{6}$/i)
    expect(p?.disclosure).toBe('public')
    expect(p?.story?.approach.length).toBeGreaterThanOrEqual(3)
    expect(p?.story?.outcome.length).toBeGreaterThanOrEqual(1)
    const text = JSON.stringify(p)
    expect(text).not.toMatch(/remotenc|\/Users\/|@remotenc\.com|cadasu\.com/i)
    for (const l of [p!.title, p!.tagline, p!.story!.problem, ...p!.story!.approach.map((a) => a.title)]) {
      expect(l.zh.length, l.zh).toBeGreaterThan(0)
      expect(l.en.length, l.en).toBeGreaterThan(0)
    }
  })

  it('MW-30: no real names leak into window-seat copy, media, architecture or illustration', async () => {
    const { archSpecs } = await import('../../illustrations/archSpecs')
    const { readFileSync } = await import('node:fs')
    const theme = readFileSync(new URL('../../illustrations/themes/window-seat.tsx', import.meta.url), 'utf8')
    const text = JSON.stringify([projects.find((p) => p.slug === 'window-seat'), media.find((m) => m.slug === 'window-seat'), archSpecs['window-seat']]) + theme
    for (const re of [/remotenc/i, /cadasu/i, /kame/i, /龜太郎/, /laushu/i, /key-man/i, /bocchi/i, /agar\b/i, /ghost-desktop/i, /moonhalf/i, /\bceg\b/i, /@remotenc/i, /\/Users\//, /weiliu/i, /GEN-\d/]) {
      expect(text, String(re)).not.toMatch(re)
    }
  })

  it('MW-30: copy says nine planets, not eight', () => {
    const lead = JSON.stringify(site)
    expect(lead).toMatch(/九顆星球/)
    expect(lead).toMatch(/Nine planets/)
    expect(lead).not.toMatch(/八顆星球|Eight planets/)
  })

  it('links every experienceId to resume.json', () => {
    const ids = new Set(experience.map((e) => e.id))
    for (const p of projects) if (p.experienceId) expect(ids, p.slug).toContain(p.experienceId)
  })

  it('keeps gaming projects anonymous with no links', () => {
    for (const p of projects.filter((x) => x.category === 'igaming')) {
      expect(p.disclosure, p.slug).toBe('anonymous')
      expect(p.links, p.slug).toEqual([])
    }
  })

  it('MW-28: featured stats carry no padded single-digit counts or ownership claims', () => {
    const ownership = /我負責|我的程式碼|由我(提交|建立)|出自我|不是我|我做|My part|Not mine|I own|are mine|my code|I created|built by me/i
    for (const p of featuredProjects) {
      for (const m of lite.confirmedMetrics(p)) {
        expect(`${m.label.zh} ${m.label.en}`, p.slug).not.toMatch(ownership)
        expect(/^(天|個|種|代)/.test(m.label.zh) && (m.numeric ?? 0) < 10, `${p.slug}: ${m.value}${m.label.zh}`).toBe(false)
        expect(m.label.zh, p.slug).not.toMatch(/語系/)
      }
      const shown = JSON.stringify([p.tagline, p.story?.problem, p.story?.architecture, p.story?.outcome, p.highlights])
      expect(shown, p.slug).not.toMatch(ownership)
    }
    expect(JSON.stringify(site), 'site lead').not.toMatch(/我負責|my part/i)
  })

  it('only marks a metric confirmed when it has a value and a source', () => {
    for (const p of projects)
      for (const m of p.metrics) {
        if (m.confirmed) {
          expect(m.value.trim(), p.slug).not.toBe('')
          expect(m.source, p.slug).toBeTruthy()
        }
      }
  })

  it.each([
    '萬瑞', 'wanrui', '內政部', 'BearDBT', '熊熊團隊', 'mypstom',
    'ceg.com.tw', 'upper-class.net', 'zeabur.app', 'remotenc',
    '（待 MW-5）', '(MW-5)',
  ])('never shows "%s"', (word) => {
    expect(allText.toLowerCase()).not.toContain(word.toLowerCase())
  })

  // Ghost 的產品規則：不對外講內部模組代號、模型與供應商
  it.each(['Petri', 'Culture', 'shifu', 'Claude', 'OpenAI', 'Anthropic', 'GPT'])('Ghost never names "%s"', (word) => {
    expect(ghostText.toLowerCase()).not.toContain(word.toLowerCase())
  })

  it('ships an up-to-date first-paint summary (run `npm run content:summary`)', () => {
    expect(lite.projects).toEqual(summarize(projects, media).projects)
    for (const p of projects) expect(lite.getCover(p.slug), p.slug).toEqual(summarize(projects, media).covers[p.slug])
    expect(PLANETS).toEqual(planetsOf(projects))
  })

  it('keeps case study text out of the first-paint summary', () => {
    for (const p of lite.projects) {
      expect(p.story, p.slug).toBeUndefined()
      expect(p.metrics.every((m) => m.confirmed && !m.source), p.slug).toBe(true)
    }
  })
})
