import { describe, expect, it } from 'vite-plus/test'
import type { ProjectDetail } from '@/api/projects'
import {
  allReleased,
  canDownload,
  deleteWarning,
  canReview,
  cssAspectRatio,
  detailRows,
  filterMedia,
  formatDuration,
  formatProjectLine,
  mediaStatusLabel,
  mediaStatusTone,
  nextStatus,
  reviewCounts,
  downloadMode,
  formatCodec,
  formatFrameRate,
  formatTimeLeft,
  moreRows,
  linkValidity,
  toggleId,
  videoQualities,
  exportOptions,
  exportUrl,
  exportFilename,
} from '../media'

const approval = (o: Partial<Record<string, number>> = {}) => ({
  total: 0,
  plan: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  awaiting: 0,
  held: 0,
  release: 0,
  archive: 0,
  ...o,
})
const bd = (count: number, o: Partial<Record<string, number>> = {}) => ({
  count,
  storageBytes: 0,
  humanReadableStorage: '0 Bytes',
  approval: approval(o),
})
const summary: ProjectDetail['mediaSummary'] = {
  totals: { count: 5, storageBytes: 0, humanReadableStorage: '0 Bytes' },
  breakdown: {
    photo: bd(3, { pending: 2, approved: 1 }),
    video: bd(2, { pending: 1, release: 1 }),
    audio: bd(0),
  },
}

describe('media domain', () => {
  it('sums review counts across types', () => {
    expect(reviewCounts(summary)).toEqual({
      pending: 3,
      approved: 1,
      rejected: 0,
      awaiting: 0,
      release: 1,
    })
  })
  it('formats the project line', () => {
    expect(formatProjectLine(summary)).toBe('3 photos · 2 videos · 3 awaiting your review')
  })
  it('converts aspect ratios', () => {
    expect(cssAspectRatio('16:9')).toBe('16 / 9')
    expect(cssAspectRatio(undefined)).toBe('3 / 4')
    expect(cssAspectRatio('bad')).toBe('3 / 4')
  })
  it('toggles review decisions', () => {
    expect(nextStatus('pending', 'approved')).toBe('approved')
    expect(nextStatus('approved', 'approved')).toBe('pending')
    expect(nextStatus('approved', 'rejected')).toBe('rejected')
  })
  it('gates download and review by status', () => {
    expect(canDownload('release')).toBe(true)
    expect(canDownload('approved')).toBe(false)
    expect(canReview('release')).toBe(false)
    expect(canReview('rejected')).toBe(true)
  })
  it('maps tones', () => {
    expect(mediaStatusTone('rejected')).toBe('danger')
    expect(mediaStatusTone('approved')).toBe('success')
    expect(mediaStatusTone('release')).toBe('success')
    expect(mediaStatusTone('pending')).toBe('warning')
  })
  it('labels statuses as the design does', () => {
    expect(mediaStatusLabel('release')).toBe('Released')
    expect(mediaStatusLabel('rejected')).toBe('Not approved')
  })
})

describe('filterMedia', () => {
  const item = (id: string, type: 'photo' | 'video', filename: string, uploadedBy?: string) => ({
    id,
    type,
    filename,
    uploadedBy,
    url: 'u',
    status: 'pending' as const,
    metadata: {},
  })
  const items = [item('a', 'photo', 'Desert_01.jpg', 'Maya'), item('b', 'video', 'Reel.mp4')]
  const ids = (list: { id: string }[]) => list.map((i) => i.id)

  it('matches filename or uploader, ignoring case', () => {
    expect(ids(filterMedia(items, ' desert '))).toEqual(['a'])
    expect(ids(filterMedia(items, 'maya'))).toEqual(['a'])
    expect(ids(filterMedia(items, ''))).toEqual(['a', 'b'])
  })

  it('narrows by type', () => {
    expect(ids(filterMedia(items, '', 'video'))).toEqual(['b'])
    expect(ids(filterMedia(items, 'desert', 'video'))).toEqual([])
  })
})

describe('toggleId', () => {
  it('adds an id that is not selected', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b'])
  })

  it('removes an id that is already selected', () => {
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b'])
  })
})
describe('formatDuration', () => {
  it('formats seconds and ignores unknown values', () => {
    expect(formatDuration(69)).toBe('01:09')
    expect(formatDuration(3723)).toBe('1:02:03')
    expect(formatDuration(null)).toBe('')
    expect(formatDuration(0)).toBe('')
  })
})

describe('detailRows', () => {
  const base = {
    id: 'm1',
    url: 'u',
    filename: 'IMG_1.jpg',
    status: 'pending' as const,
    type: 'photo' as const,
    metadata: { resolution: '1080p' },
  }
  const label = (rows: { label: string }[]) => rows.map((r) => r.label)

  it('lists only the facts the list item has', () => {
    expect(label(detailRows(base, () => ''))).toEqual(['Type', 'Format', 'Resolution'])
  })

  it('adds file facts and EXIF from the detail response', () => {
    const rows = detailRows(
      {
        ...base,
        sizeBytes: 5242880,
        createdAt: '2026-11-14T00:00:00Z',
        uploadedBy: 'Maya',
        version: 2,
        exif: { camera: 'Sony A7 IV', iso: 200, location: 'Studio' },
      },
      () => '2h ago',
    )
    expect(rows).toContainEqual({ label: 'Size', value: '5.0 MB' })
    expect(rows).toContainEqual({ label: 'Created At', value: '2h ago' })
    expect(rows).toContainEqual({ label: 'Person', value: 'Maya' })
    expect(rows).toContainEqual({ label: 'Version', value: 'v2' })
    expect(rows).toContainEqual({ label: 'Camera', value: 'Sony A7 IV' })
    expect(rows).toContainEqual({ label: 'ISO', value: '200' })
  })

  it('shows no EXIF rows when exif is null', () => {
    expect(label(detailRows({ ...base, exif: null }, () => ''))).not.toContain('Camera')
  })

  it('downloads one file directly and several as a zip', () => {
    expect(downloadMode(1)).toBe('single')
    expect(downloadMode(2)).toBe('zip')
  })

  it('words the link lifetime', () => {
    expect(formatTimeLeft(86340)).toBe('23 h 59 min')
    expect(formatTimeLeft(240)).toBe('4 min')
    expect(formatTimeLeft(20)).toBe('less than a minute')
    expect(linkValidity(3600)).toBe('The link is valid for 1 hour.')
    expect(linkValidity(86400)).toBe('The link is valid for 24 hours.')
    expect(linkValidity(900)).toBe('The link is valid for 15 minutes.')
    expect(linkValidity()).toBe('')
  })

  it('warns about deleting one or many files', () => {
    expect(deleteWarning(1)).toContain('The file, its versions and comments are removed')
    expect(deleteWarning(3)).toContain('These 3 files')
    expect(deleteWarning(1)).toContain('including the client')
  })

  it('allows download only when every selected file is released', () => {
    const items = [
      { id: 'a', status: 'release' },
      { id: 'b', status: 'approved' },
    ] as never
    expect(allReleased(items, ['a'])).toBe(true)
    expect(allReleased(items, ['a', 'b'])).toBe(false)
  })
})
describe('moreRows', () => {
  const item = {
    id: 'm1',
    url: 'u',
    filename: 'clip.mp4',
    status: 'pending' as const,
    type: 'video' as const,
    metadata: {},
  }

  it('lists codec, bit depth, frame rate and GPS in that order', () => {
    const rows = moreRows({
      ...item,
      exif: {
        codec: 'h264',
        bitDepth: '8 bit',
        frameRate: 29.97,
        gps: { lat: 26.9124, lng: 75.7873 },
      },
    })
    expect(rows.map((r) => [r.label, r.value])).toEqual([
      ['Codec', 'H.264 (AVC)'],
      ['Bit depth', '8 bit'],
      ['Frame rate', '29.97 fps'],
      ['GPS', '26.91240, 75.78730'],
    ])
    expect(rows[3]!.href).toBe('https://www.google.com/maps?q=26.9124,75.7873')
  })

  it('leaves out what the file does not have', () => {
    expect(moreRows({ ...item, exif: null })).toEqual([])
    expect(moreRows({ ...item, exif: { bitDepth: '10 bit' } }).map((r) => r.label)).toEqual([
      'Bit depth',
    ])
    expect(moreRows(item)).toEqual([])
  })

  it('names codecs and frame rates', () => {
    expect(formatCodec('hevc')).toBe('H.265 (HEVC)')
    expect(formatCodec('mjpeg')).toBe('MJPEG')
    expect(formatFrameRate(24)).toBe('24 fps')
    expect(formatFrameRate(23.976023)).toBe('23.98 fps')
  })
})
describe('videoQualities', () => {
  const url = 'https://cdn.test/media/video/s_1280x720/clip.mp4'

  it('offers every size up to the source, sharpest first, by swapping the size in the URL', () => {
    const list = videoQualities(url, '1920 × 1080')
    expect(list.map((q) => q.label)).toEqual(['1080p', '720p', '480p'])
    expect(list[0]!.url).toBe('https://cdn.test/media/video/s_1920x1080/clip.mp4')
    expect(list[2]!.url).toBe('https://cdn.test/media/video/s_854x480/clip.mp4')
  })

  it('leaves out sizes the source does not reach, judging a portrait clip by its short side', () => {
    expect(videoQualities(url, '1596 × 898').map((q) => q.label)).toEqual(['720p', '480p'])
    expect(videoQualities(url, '720p').map((q) => q.label)).toEqual(['720p', '480p'])
    expect(videoQualities(url, '720 × 1280').map((q) => q.label)).toEqual(['720p', '480p'])
  })

  it('offers all sizes when the source size is unknown and the smallest for a tiny clip', () => {
    expect(videoQualities(url).map((q) => q.label)).toEqual(['1080p', '720p', '480p'])
    expect(videoQualities(url, '320 × 240').map((q) => q.label)).toEqual(['480p'])
  })

  it('offers nothing when the URL carries no size', () => {
    expect(videoQualities('/clip.mp4', '1920 × 1080')).toEqual([])
  })
})
describe('export as', () => {
  it('offers the formats for a photo only, with the original shown by its type and size', () => {
    const photo = { type: 'photo' as const, filename: 'a.jpg', sizeBytes: 4_300_000 }
    const list = exportOptions(photo)
    expect(list.map((o) => o.key)).toEqual(['original', 'web', 'webp', 'avif'])
    expect(list[0]!.hint).toBe('JPG · 4.1 MB')
    expect(exportOptions({ ...photo, type: 'video' as const })).toEqual([])
    expect(exportOptions({ ...photo, sizeBytes: null })[0]!.hint).toBe('JPG')
  })

  it('swaps the size args of the image URL for the export args', () => {
    const url = 'https://cdn.test/media/image/s_810x1080/photo-1'
    expect(exportUrl(url, 'web')).toBe('https://cdn.test/media/image/f_jpeg,w_2048/photo-1')
    expect(exportUrl(url, 'avif')).toBe('https://cdn.test/media/image/f_avif/photo-1')
    expect(exportUrl('/poster.jpg', 'webp')).toBeNull()
  })

  it('renames the file with the new extension', () => {
    expect(exportFilename('Desert Look.07.jpg', 'webp')).toBe('Desert Look.07.webp')
    expect(exportFilename('noext', 'web')).toBe('noext.jpg')
  })
})