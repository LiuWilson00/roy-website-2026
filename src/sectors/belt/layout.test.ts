import { describe, expect, it } from 'vitest'
import { archiveProjects } from '../../content/catalog'
import { BELT_FILTERS, beltLayout, matchesFilter, seeded, sortByRecency, yearOf } from './layout'

describe('belt layout', () => {
  const projects = sortByRecency(archiveProjects)
  const rocks = beltLayout(projects)

  it('每個 archive 專案一顆石頭，位置在範圍內', () => {
    expect(rocks).toHaveLength(archiveProjects.length)
    expect(new Set(rocks.map((r) => r.slug)).size).toBe(rocks.length)
    for (const r of rocks) {
      expect(r.x).toBeGreaterThanOrEqual(0.05)
      expect(r.x).toBeLessThanOrEqual(0.95)
      expect(r.y).toBeGreaterThanOrEqual(0.08)
      expect(r.y).toBeLessThanOrEqual(0.92)
      expect(r.points.split(' ').length).toBeGreaterThanOrEqual(8)
    }
  })

  it('同樣的輸入每次結果一樣', () => {
    expect(beltLayout(projects)).toEqual(rocks)
    expect(seeded('a')()).toBe(seeded('a')())
    expect(seeded('a')()).not.toBe(seeded('b')())
  })

  it('越新越大；博弈類是暗色', () => {
    const newest = rocks[0]
    const oldest = rocks[rocks.length - 1]
    expect(newest.size).toBeGreaterThan(oldest.size)
    for (const p of projects) {
      expect(rocks.find((r) => r.slug === p.slug)?.dark).toBe(p.category === 'igaming')
    }
  })

  it('石頭在 1000×700 的區域裡不會疊到看不見（中心距離 ≥ 60px）', () => {
    for (let i = 0; i < rocks.length; i++) {
      for (let j = i + 1; j < rocks.length; j++) {
        const d = Math.hypot((rocks[i].x - rocks[j].x) * 1000, (rocks[i].y - rocks[j].y) * 700)
        expect(d, `${rocks[i].slug} vs ${rocks[j].slug}`).toBeGreaterThanOrEqual(60)
      }
    }
  })

  it('排序：新的在前', () => {
    const years = projects.map(yearOf)
    expect([...years].sort((a, b) => b - a)).toEqual(years)
  })

  it('篩選：每個專案恰好屬於一個分類，all 全中', () => {
    for (const p of archiveProjects) {
      expect(matchesFilter(p, 'all')).toBe(true)
      expect(BELT_FILTERS.filter((f) => f !== 'all' && matchesFilter(p, f)), p.slug).toHaveLength(1)
    }
  })
})
