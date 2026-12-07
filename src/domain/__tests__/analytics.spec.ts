import { describe, expect, it } from 'vite-plus/test'
import { analyticsApi } from '@/api/analytics'
import { barHeights, changeOf, formatNumber, rangeSubtitle } from '../analytics'

describe('analytics domain', () => {
  it('shows the change as a percentage or a plain difference', () => {
    expect(changeOf({ value: 3842, previous: 3341 }, true)).toEqual({ text: '+15%', tone: 'up' })
    expect(changeOf({ value: 89, previous: 77 }, false)).toEqual({ text: '+12', tone: 'up' })
    expect(changeOf({ value: 90, previous: 100 }, true)).toEqual({ text: '−10%', tone: 'down' })
    expect(changeOf({ value: 5, previous: 5 }, true)).toEqual({ text: '0%', tone: 'flat' })
    expect(changeOf({ value: 5, previous: 0 }, true).text).toBe('+100%')
  })

  it('scales bars to the tallest one and keeps every day visible', () => {
    expect(barHeights([50, 100, 0])).toEqual([50, 100, 8])
    expect(barHeights([0, 0])).toEqual([8, 8])
  })

  it('formats numbers and the subtitle', () => {
    expect(formatNumber(3842)).toBe('3,842')
    expect(rangeSubtitle(7)).toBe('All projects · Last 7 days')
  })
})

describe('analytics mock', () => {
  it('returns one bar per day and the design figures for 30 days', async () => {
    const d = await analyticsApi.get(30)
    expect(d.viewsPerDay).toHaveLength(30)
    expect(d.views.value).toBe(3842)
    expect((await analyticsApi.get(7)).viewsPerDay).toHaveLength(7)
    expect((await analyticsApi.get(90)).views.value).toBe(11526)
  })

  it('is the same on every call', async () => {
    expect(await analyticsApi.get(30)).toEqual(await analyticsApi.get(30))
  })
})