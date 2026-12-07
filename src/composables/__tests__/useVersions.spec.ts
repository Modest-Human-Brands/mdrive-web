import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { ref } from 'vue'

const versionsApi = vi.hoisted(() => ({
  list: vi.fn<(...args: unknown[]) => unknown>(),
  start: vi.fn<(...args: unknown[]) => unknown>(),
}))
const uploads = vi.hoisted(() => ({
  putFile: vi.fn<(...args: unknown[]) => Promise<void>>(),
  batchStatus: vi.fn<(...args: unknown[]) => unknown>(),
}))
vi.mock('@/api/versions', () => ({ versionsApi }))
vi.mock('@/api/uploads', () => ({
  putFile: uploads.putFile,
  uploadsApi: { batchStatus: uploads.batchStatus },
}))

import { useVersions } from '@/composables/useVersions'

const list = (n: number) => ({
  mediaId: 'm',
  expiresIn: 3600,
  versions: Array.from({ length: n }, (_, i) => ({ version: n - i, current: i === 0 })),
})
const file = new File(['x'], 'new.jpg', { type: 'image/jpeg' })

describe('useVersions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('loads the history of the media', async () => {
    versionsApi.list.mockResolvedValueOnce(list(3))
    const v = useVersions(ref('m'))
    await v.load()
    expect(v.versions.value).toHaveLength(3)
    expect(versionsApi.list).toHaveBeenCalledWith('m')
  })

  it('keeps the message when the history cannot be loaded', async () => {
    versionsApi.list.mockRejectedValueOnce(new Error('boom'))
    const v = useVersions(ref('m'))
    await v.load()
    expect(v.error.value).toBe('boom')
  })

  it('uploads, waits for processing, reloads the history', async () => {
    versionsApi.start.mockResolvedValueOnce({
      batchId: 'b',
      version: 4,
      uploads: [{ filename: 'f.jpg', uploadId: 'u', uploadUrl: 'https://s3.test/put' }],
    })
    uploads.putFile.mockResolvedValueOnce()
    uploads.batchStatus
      .mockResolvedValueOnce({ uploads: [{ uploadId: 'u', status: 'processing' }] })
      .mockResolvedValueOnce({ uploads: [{ uploadId: 'u', status: 'completed' }] })
    versionsApi.list.mockResolvedValueOnce(list(4))

    const v = useVersions(ref('m'))
    const done = v.upload(file, '  Warmer tones ')
    await vi.advanceTimersByTimeAsync(5000)

    expect(await done).toBe(true)
    expect(versionsApi.start).toHaveBeenCalledWith(
      'm',
      { filename: 'new.jpg', mimeType: 'image/jpeg', sizeBytes: 1 },
      'Warmer tones',
    )
    expect(v.versions.value).toHaveLength(4)
    expect(v.state.value).toBe('idle')
  })

  it('reports a failed upload and allows another try', async () => {
    versionsApi.start.mockRejectedValueOnce(new Error('A new version of a photo must be a photo'))
    const v = useVersions(ref('m'))
    expect(await v.upload(file, '')).toBe(false)
    expect(v.state.value).toBe('failed')
    expect(v.uploadError.value).toContain('must be a photo')
    v.reset()
    expect(v.state.value).toBe('idle')
  })

  it('fails when the server cannot process the file', async () => {
    versionsApi.start.mockResolvedValueOnce({
      batchId: 'b',
      version: 2,
      uploads: [{ filename: 'f.jpg', uploadId: 'u', uploadUrl: 'https://s3.test/put' }],
    })
    uploads.putFile.mockResolvedValueOnce()
    uploads.batchStatus.mockResolvedValueOnce({
      uploads: [{ uploadId: 'u', status: 'failed', error: 'Unreadable image' }],
    })
    const v = useVersions(ref('m'))
    const done = v.upload(file, '')
    await vi.advanceTimersByTimeAsync(3000)
    expect(await done).toBe(false)
    expect(v.uploadError.value).toBe('Unreadable image')
  })
})