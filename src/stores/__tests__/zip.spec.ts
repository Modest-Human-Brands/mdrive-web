import { beforeEach, afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  startZip: vi.fn<(...args: unknown[]) => unknown>(),
  zipStatus: vi.fn<(...args: unknown[]) => unknown>(),
}))
vi.mock('@/api/media', () => ({ mediaApi: api }))

import { ApiError } from '@/api/http'
import { useZipStore } from '@/stores/zip'

describe('zip store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('polls until the zip is ready, then has a link to save', async () => {
    api.startZip.mockResolvedValue({ jobId: 'zip_1', state: 'preparing', fileCount: 2 })
    api.zipStatus
      .mockResolvedValueOnce({ jobId: 'zip_1', state: 'preparing', fileCount: 2 })
      .mockResolvedValueOnce({ jobId: 'zip_1', state: 'ready', fileCount: 2, url: 'http://x/z' })
    const zip = useZipStore()

    await zip.start('p', 'Shoot', ['a', 'b'])
    expect(api.startZip).toHaveBeenCalledWith('p', ['a', 'b'])
    expect(zip.preparing).toBe(true)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(2000)
    expect(zip.job?.state).toBe('ready')
    expect(zip.preparing).toBe(false)
    expect(zip.job?.url).toBe('http://x/z')
  })

  it('shows the server reason when the zip cannot start', async () => {
    api.startZip.mockRejectedValue(new ApiError(413, 'A zip holds at most 100 files.'))
    const zip = useZipStore()
    await zip.start('p', 'Shoot', ['a'])
    expect(zip.error).toBe('A zip holds at most 100 files.')
    expect(zip.job).toBeNull()
    expect(zip.visible).toBe(true)
  })

  it('reports a failed or expired zip and stops polling', async () => {
    api.startZip.mockResolvedValue({ jobId: 'zip_1', state: 'preparing', fileCount: 1 })
    api.zipStatus.mockRejectedValue(new ApiError(410, 'This zip has expired. Build it again.'))
    const zip = useZipStore()
    await zip.start('p', 'Shoot', ['a'])
    await vi.advanceTimersByTimeAsync(0)
    expect(zip.error).toBe('This zip has expired. Build it again.')
    await vi.advanceTimersByTimeAsync(10000)
    expect(api.zipStatus).toHaveBeenCalledTimes(1)
  })

  it('dismiss forgets the job and ends polling', async () => {
    api.startZip.mockResolvedValue({ jobId: 'zip_1', state: 'preparing', fileCount: 1 })
    api.zipStatus.mockResolvedValue({ jobId: 'zip_1', state: 'preparing', fileCount: 1 })
    const zip = useZipStore()
    await zip.start('p', 'Shoot', ['a'])
    await vi.advanceTimersByTimeAsync(0)
    zip.dismiss()
    await vi.advanceTimersByTimeAsync(10000)
    expect(zip.visible).toBe(false)
    expect(api.zipStatus).toHaveBeenCalledTimes(1)
  })
})