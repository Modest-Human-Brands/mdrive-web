import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { ref } from 'vue'

const api = vi.hoisted(() => ({
  releaseOverview: vi.fn<(...args: unknown[]) => unknown>(),
  requestRelease: vi.fn<(...args: unknown[]) => unknown>(),
  release: vi.fn<(...args: unknown[]) => unknown>(),
  undoRelease: vi.fn<(...args: unknown[]) => unknown>(),
  media: vi.fn<(...args: unknown[]) => unknown>(),
}))
vi.mock('@/api/projects', () => ({ projectsApi: api }))

import { useRelease } from '@/composables/useRelease'

const overview = (awaiting: number) => ({
  projectId: 'p',
  summary: { awaiting, held: 0, released: 0 },
  items: [],
})

describe('useRelease', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loads the overview and tolerates a failure', async () => {
    const { overview: state, load } = useRelease(ref('p'), vi.fn<() => void>())
    api.releaseOverview.mockResolvedValueOnce(overview(2))
    await load()
    expect(state.value?.summary.awaiting).toBe(2)

    api.releaseOverview.mockRejectedValueOnce(new Error('x'))
    await load()
    expect(state.value).toBeNull()
  })

  it('requests release for every approved file across pages', async () => {
    api.media
      .mockResolvedValueOnce({ data: [{ id: 'a' }, { id: 'b' }], totalItems: 3 })
      .mockResolvedValueOnce({ data: [{ id: 'c' }], totalItems: 3 })
    api.requestRelease.mockResolvedValue(overview(3))
    const onChange = vi.fn<() => void>()
    const { requestApproved } = useRelease(ref('p'), onChange)

    expect(await requestApproved()).toBe(3)
    expect(api.requestRelease).toHaveBeenCalledWith('p', ['a', 'b', 'c'])
    expect(onChange).toHaveBeenCalled()
  })

  it('sends nothing when no file is approved', async () => {
    api.media.mockResolvedValue({ data: [], totalItems: 0 })
    const { requestApproved } = useRelease(ref('p'), vi.fn<() => void>())
    expect(await requestApproved()).toBe(0)
    expect(api.requestRelease).not.toHaveBeenCalled()
  })

  it('keeps the server reason when the team release fails', async () => {
    const { ApiError } = await import('@/api/http')
    api.release.mockRejectedValue(new ApiError(409, 'No files are awaiting release'))
    const { release, error, busy } = useRelease(ref('p'), vi.fn<() => void>())
    expect(await release([])).toBeNull()
    expect(error.value).toBe('No files are awaiting release')
    expect(busy.value).toBe(false)
  })

  it('passes held-back ids to the release and refreshes', async () => {
    api.release.mockResolvedValue(overview(0))
    const onChange = vi.fn<() => void>()
    const { release } = useRelease(ref('p'), onChange)
    await release(['x'])
    expect(api.release).toHaveBeenCalledWith('p', ['x'])
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})