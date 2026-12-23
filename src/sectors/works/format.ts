/** 作品區的小工具（純函式，有測試）。 */
import type { Metric, Period } from '../../content/schema'

/** '2026-06' → '2026.06'；'present' → now */
export const formatYm = (ym: string, now: string): string => (ym === 'present' ? now : ym.replace('-', '.'))

export const formatPeriod = (p: Period, now: string): string =>
  p.start === p.end ? formatYm(p.start, now) : `${formatYm(p.start, now)} — ${formatYm(p.end, now)}`

/**
 * 把 Metric.value 拆成 CountUp 用的前綴／數字／後綴。例 '3,100+' → { value: 3100, suffix: '+', grouped: true }。
 * 帶「+」的是「至少」：numeric 可以比顯示的大（'430+' 對 433），終點用顯示的數字。
 * 沒有 numeric、或 value 裡找不到對應的數字 → null（直接顯示原字串）。
 */
export function splitMetric(m: Pick<Metric, 'value' | 'numeric'>): { prefix: string; suffix: string; value: number; decimals: number; grouped: boolean } | null {
  if (m.numeric === undefined) return null
  const match = m.value.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/)
  if (!match) return null
  const [, prefix, digits, suffix] = match
  const parsed = Number(digits.replace(/,/g, ''))
  if (!Number.isFinite(parsed) || (parsed !== m.numeric && !(suffix.startsWith('+') && m.numeric > parsed))) return null
  return { prefix, suffix, value: parsed, decimals: (digits.split('.')[1] ?? '').length, grouped: digits.includes(',') }
}
