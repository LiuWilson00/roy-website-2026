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
import { ghost } from './ghost'
import { HIDDEN_PROJECT_SLUGS } from './index'

const allText = JSON.stringify({ projects, site, experience, skills, coreValues })
// ghost 暫時隱藏（不在 projects 裡），直接讀檔，規則照樣守住
const ghostText = JSON.stringify(ghost)

describe('content (MW-5)', () => {
  it('passes schema validation without errors', () => {
    const errors = validateContent(projects, media).filter((i) => i.level === 'error')
    expect(errors).toEqual([])
  })

  it('has five featured projects (cadasu-pro／cadasu-saas／ghost 暫時隱藏), each with a distinct body and a case study', () => {
    expect(featuredProjects).toHaveLength(5)
    expect(new Set(featuredProjects.map((p) => p.body)).size).toBe(5)
    for (const p of featuredProjects) expect(p.story?.approach.length).toBeGreaterThanOrEqual(2)
  })

  it('does not ship hidden projects (content, media, planets)', () => {
    for (const slug of HIDDEN_PROJECT_SLUGS) {
      expect(projects.map((p) => p.slug)).not.toContain(slug)
      expect(media.map((m) => m.slug)).not.toContain(slug)
      expect(PLANETS.map((p) => p.slug)).not.toContain(slug)
      expect(lite.projects.map((p) => p.slug)).not.toContain(slug)
    }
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
