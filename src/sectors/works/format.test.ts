import { describe, expect, it } from 'vitest'
import { featuredProjects } from '../../content/catalog'
import { formatPeriod, splitMetric } from './format'

describe('works format', () => {
  it('formatPeriod', () => {
    expect(formatPeriod({ start: '2026-06', end: 'present' }, 'Now')).toBe('2026.06 — Now')
    expect(formatPeriod({ start: '2024', end: '2024' }, 'Now')).toBe('2024')
  })

  it('splitMetric 拆前後綴與千分位', () => {
    expect(splitMetric({ value: '3,100+', numeric: 3100 })).toEqual({ prefix: '', suffix: '+', value: 3100, decimals: 0, grouped: true })
    expect(splitMetric({ value: '-40%', numeric: 40 })).toEqual({ prefix: '-', suffix: '%', value: 40, decimals: 0, grouped: false })
    expect(splitMetric({ value: '99.9%', numeric: 99.9 })?.decimals).toBe(1)
    // 「+」＝至少：numeric 比字面大也算數，跳到字面上的數字
    expect(splitMetric({ value: '430+', numeric: 433 })?.value).toBe(430)
    expect(splitMetric({ value: '430+', numeric: 420 })).toBeNull()
    expect(splitMetric({ value: '8' })).toBeNull()
    expect(splitMetric({ value: 'n/a', numeric: 3 })).toBeNull()
    // numeric 跟字面對不上就不滾動，直接顯示原字串
    expect(splitMetric({ value: '2 天', numeric: 48 })).toBeNull()
  })

  it('featured 的已確認數字都顯示得出來', () => {
    for (const p of featuredProjects) {
      for (const m of p.metrics.filter((x) => x.confirmed)) {
        expect(m.value.trim().length, `${p.slug} ${m.label.zh}`).toBeGreaterThan(0)
      }
    }
  })
})
