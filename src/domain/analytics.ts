import type { AnalyticsRange, Metric } from '@/api/analytics'

export const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
]

export const formatNumber = (n: number): string => new Intl.NumberFormat('en-US').format(n)

export interface Change {
  /** "+15%" for large numbers, "+12" for small counts */
  text: string
  tone: 'up' | 'down' | 'flat'
}

/** Change against the period before: a percentage, or a plain difference for counts under 100. */
export function changeOf(metric: Metric, percent: boolean): Change {
  const diff = metric.value - metric.previous
  const tone = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat'
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : ''
  if (!percent) return { text: `${sign}${Math.abs(diff)}`, tone }
  if (metric.previous === 0) return { text: diff === 0 ? '0%' : '+100%', tone }
  return { text: `${sign}${Math.round((Math.abs(diff) / metric.previous) * 100)}%`, tone }
}

/** Bar heights as percentages of the tallest bar, never below 8 so every day shows. */
export function barHeights(values: readonly number[]): number[] {
  const max = Math.max(0, ...values)
  if (max === 0) return values.map(() => 8)
  return values.map((v) => Math.max(8, Math.round((v / max) * 100)))
}

export const rangeSubtitle = (range: AnalyticsRange): string => `All projects · Last ${range} days`