export type AnalyticsRange = 7 | 30 | 90

export interface Metric {
  value: number
  /** Value in the period before, for the change line */
  previous: number
}

export interface Ranked {
  label: string
  value: number
}

export interface Analytics {
  views: Metric
  downloads: Metric
  comments: Metric
  /** Views per day, oldest first */
  viewsPerDay: number[]
  topProjects: Ranked[]
  sources: Ranked[]
  devices: Ranked[]
  countries: Ranked[]
}

/** The design's sample figures for 30 days; the other ranges are scaled from them. */
const BASE: Omit<Analytics, 'viewsPerDay'> = {
  views: { value: 3842, previous: 3341 },
  downloads: { value: 517, previous: 488 },
  comments: { value: 89, previous: 77 },
  topProjects: [
    { label: 'Rajasthan E-Commerce Shoot', value: 1126 },
    { label: 'Brand Film Series', value: 804 },
    { label: 'Festive Campaign', value: 612 },
    { label: 'Monsoon Lookbook', value: 538 },
    { label: 'Product Launch Reel', value: 301 },
  ],
  sources: [
    { label: 'Client share links', value: 2310 },
    { label: 'Team', value: 984 },
    { label: 'Email', value: 372 },
    { label: 'Direct', value: 128 },
    { label: 'Other', value: 48 },
  ],
  devices: [
    { label: 'Desktop', value: 52 },
    { label: 'Mobile', value: 43 },
    { label: 'Tablet', value: 5 },
  ],
  countries: [
    { label: 'India', value: 3106 },
    { label: 'Poland', value: 288 },
    { label: 'United Kingdom', value: 214 },
    { label: 'Bangladesh', value: 142 },
    { label: 'United States', value: 92 },
  ],
}

const scale = (n: number, k: number) => Math.round(n * k)
const scaleRanked = (rows: Ranked[], k: number) =>
  rows.map((r) => ({ label: r.label, value: scale(r.value, k) }))

/** A repeatable wave, so the chart looks the same on every visit. */
function series(days: number, total: number): number[] {
  const raw = Array.from(
    { length: days },
    (_, i) => 1 + 0.35 * Math.sin(i / 2.3) + 0.25 * (i / days),
  )
  const sum = raw.reduce((a, b) => a + b, 0)
  return raw.map((v) => Math.max(1, Math.round((v / sum) * total)))
}

/**
 * MOCK: code-drive has no analytics endpoints yet. Returns sample figures,
 * scaled to the range. Replace with the real endpoint (see docs/api-contract-proposals.md).
 */
export const analyticsApi = {
  async get(range: AnalyticsRange): Promise<Analytics> {
    const k = range / 30
    return {
      views: { value: scale(BASE.views.value, k), previous: scale(BASE.views.previous, k) },
      downloads: {
        value: scale(BASE.downloads.value, k),
        previous: scale(BASE.downloads.previous, k),
      },
      comments: {
        value: scale(BASE.comments.value, k),
        previous: scale(BASE.comments.previous, k),
      },
      viewsPerDay: series(range, scale(BASE.views.value, k)),
      topProjects: scaleRanked(BASE.topProjects, k),
      sources: scaleRanked(BASE.sources, k),
      devices: BASE.devices,
      countries: scaleRanked(BASE.countries, k),
    }
  },
}