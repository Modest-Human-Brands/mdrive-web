import { describe, expect, it } from 'vite-plus/test'
import {
  anchorStyle,
  formatTimecode,
  initial,
  nextZoom,
  pinsAt,
  scrubPercent,
  timeAgo,
  timelineEntries,
  toPercent,
} from '../comments'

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
describe('video timecodes', () => {
  it('formats seconds as mm:ss, with hours when needed', () => {
    expect(formatTimecode(0)).toBe('00:00')
    expect(formatTimecode(19.9)).toBe('00:19')
    expect(formatTimecode(3723)).toBe('1:02:03')
    expect(formatTimecode(Number.NaN)).toBe('00:00')
  })

  it('shows a timed pin only near its second', () => {
    const pins = [{ id: 'a', timecodeSec: 7 }, { id: 'b', timecodeSec: 31 }, { id: 'c' }]
    expect(pinsAt(pins, 8).map((p) => p.id)).toEqual(['a', 'c'])
    expect(pinsAt(pins, 20).map((p) => p.id)).toEqual(['c'])
  })

  it('places a time on the scrub bar', () => {
    expect(scrubPercent(12, 48)).toBe(25)
    expect(scrubPercent(99, 48)).toBe(100)
    expect(scrubPercent(5, 0)).toBe(0)
  })
})
describe('comment spots', () => {
  const rect = { left: 0, top: 0, width: 200, height: 100 }

  it('turns a click into a point and a drag into an area from its top-left corner', async () => {
    const { spotFromDrag } = await import('../comments')
    expect(spotFromDrag({ x: 100, y: 50 }, { x: 102, y: 51 }, rect)).toEqual({ x: 51, y: 51 })
    expect(spotFromDrag({ x: 120, y: 60 }, { x: 40, y: 20 }, rect)).toEqual({
      x: 20,
      y: 20,
      w: 40,
      h: 40,
    })
  })

  it('tells areas from points', async () => {
    const { isArea } = await import('../comments')
    expect(isArea({ x: 1, y: 2, w: 3, h: 4 })).toBe(true)
    expect(isArea({ x: 1, y: 2 })).toBe(false)
    expect(isArea(null)).toBe(false)
  })

  it('lists timed comments in playing order for the scrub bar', async () => {
    const { seekMarks } = await import('../comments')
    const c = (id: string, t: number | null) =>
      ({ commentId: id, text: id, timecodeSec: t, author: { name: 'A' } }) as never
    expect(
      seekMarks([c('b', 30), c('x', null), c('a', 3)]).map((m) => [m.commentId, m.at]),
    ).toEqual([
      ['a', 3],
      ['b', 30],
    ])
  })
})