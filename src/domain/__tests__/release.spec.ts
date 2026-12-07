import { describe, expect, it } from 'vite-plus/test'
import { releaseBanners, releaseRows } from '@/domain/release'

const summary = (awaiting: number, held: number, released: number) => ({
  awaiting,
  held,
  released,
})

describe('releaseBanners', () => {
  it('shows nothing without a release state', () => {
    expect(releaseBanners(summary(0, 0, 0), false)).toEqual([])
  })

  it('tells the client the request is waiting', () => {
    const banner = releaseBanners(summary(3, 0, 0), false)[0]!
    expect(banner).toMatchObject({ chip: 'Release requested', tone: 'warning' })
    expect(banner.text).toContain('3 approved files are waiting for the team')
    expect(banner.action).toBeUndefined()
  })

  it('gives the team a Review release button', () => {
    const banner = releaseBanners(summary(1, 0, 0), true)[0]!
    expect(banner.text).toContain('1 approved file is ready for your release approval')
    expect(banner.action).toBe('review')
  })

  it('names who submitted the review and when', () => {
    const now = Date.parse('2026-12-07T12:00:00Z')
    const request = { by: 'Sarah Connor', at: '2026-12-07T10:00:00Z' }
    expect(releaseBanners(summary(3, 0, 0), true, request, now)[0]!.text).toBe(
      'Sarah Connor submitted a review 2h ago. 3 approved files are ready for your release approval.',
    )
    expect(releaseBanners(summary(3, 0, 0), false, request, now)[0]!.text).toBe(
      "Review submitted 2h ago. 3 approved files are waiting for the team to approve the release. You'll be able to download them then.",
    )
  })

  it('shows Released with the held-back count and Undo for the team', () => {
    const banner = releaseBanners(summary(0, 1, 2), true)[0]!
    expect(banner).toMatchObject({ chip: 'Released', tone: 'success', action: 'undo' })
    expect(banner.text).toBe('Release approved. 2 files released. 1 file was held back.')
  })

  it('tells the client the files can be downloaded', () => {
    const banner = releaseBanners(summary(0, 0, 3), false)[0]!
    expect(banner.text).toBe('The team approved the release. 3 files are ready to download.')
    expect(banner.action).toBeUndefined()
  })

  it('shows a held-only state', () => {
    const banner = releaseBanners(summary(0, 2, 0), false)[0]!
    expect(banner).toMatchObject({ kind: 'held', chip: 'Held back' })
  })

  it('shows a new request next to earlier released files', () => {
    expect(releaseBanners(summary(2, 0, 3), true).map((b) => b.kind)).toEqual([
      'requested',
      'released',
    ])
  })
})

describe('releaseRows', () => {
  it('lists awaiting and held files only', () => {
    const rows = releaseRows({
      projectId: 'p',
      summary: summary(1, 1, 1),
      items: [
        { mediaId: 'a', filename: 'a.jpg', state: 'awaiting' },
        { mediaId: 'b', filename: 'b.jpg', state: 'held' },
        { mediaId: 'c', filename: 'c.jpg', state: 'release' },
      ],
    })
    expect(rows.map((r) => r.mediaId)).toEqual(['a', 'b'])
  })

  it('is empty without an overview', () => {
    expect(releaseRows(null)).toEqual([])
  })
})