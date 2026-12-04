import { describe, expect, it } from 'vite-plus/test'
import { anchorStyle, initial, nextZoom, timeAgo, timelineEntries, toPercent } from '../comments'

const now = new Date('2026-05-10T12:00:00Z').getTime()

describe('comments domain', () => {
  it('formats relative time', () => {
    expect(timeAgo('2026-05-10T11:59:40Z', now)).toBe('just now')
    expect(timeAgo('2026-05-10T11:30:00Z', now)).toBe('30m ago')
    expect(timeAgo('2026-05-10T10:00:00Z', now)).toBe('2h ago')
    expect(timeAgo('2026-05-08T12:00:00Z', now)).toBe('2d ago')
    expect(timeAgo('nope', now)).toBe('')
  })

  it('takes the first letter as initial', () => {
    expect(initial('sarah Connor')).toBe('S')
    expect(initial('  ')).toBe('?')
  })

  it('converts pointer to clamped percentages', () => {
    const rect = { left: 100, top: 50, width: 400, height: 200 }
    expect(toPercent({ x: 300, y: 150 }, rect)).toEqual({ x: 50, y: 50 })
    expect(toPercent({ x: 0, y: 999 }, rect)).toEqual({ x: 0, y: 100 })
    expect(toPercent({ x: 281, y: 100 }, rect)).toEqual({ x: 45.3, y: 25 })
  })

  it('clamps zoom', () => {
    expect(nextZoom(1, -1)).toBe(1)
    expect(nextZoom(1, 1)).toBe(1.5)
    expect(nextZoom(3, 1)).toBe(3)
  })
})
describe('comment layout', () => {
  it('merges replies into one list, oldest first', () => {
    const c = (commentId: string, createdAt: string, replies: unknown[] = []) =>
      ({ commentId, createdAt, replies }) as never
    const entries = timelineEntries([c('a', '1', [c('r', '3')]), c('b', '2')])
    expect(entries.map((e) => [e.comment.commentId, e.thread.commentId])).toEqual([
      ['a', 'a'],
      ['b', 'b'],
      ['r', 'a'],
    ])
  })

  it('keeps a floating card inside the media', () => {
    expect(anchorStyle({ x: 80, y: 20 })).toMatchObject({
      left: '80%',
      top: 'calc(20% + 1.25rem)',
      transform: 'translateX(-80%) scale(1)',
    })
    expect(anchorStyle({ x: 10, y: 90 }, 2)).toMatchObject({
      bottom: 'calc(10% + 1.25rem)',
      transform: 'translateX(-10%) scale(0.5)',
    })
  })
})