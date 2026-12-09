import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { effectScope, nextTick, ref } from 'vue'

vi.mock('@/api/media', () => ({
  mediaApi: {
    rendition: vi.fn<(...args: unknown[]) => unknown>(),
    resetRendition: vi.fn<(...args: unknown[]) => unknown>(),
  },
}))

import { mediaApi } from '@/api/media'
import { useRendition } from '../useRendition'

const rendition = vi.mocked(mediaApi.rendition)
const reset = vi.mocked(mediaApi.resetRendition)

function mount(id: string | undefined, enabled = true) {
  const scope = effectScope()
  const mediaId = ref(id)
  const result = scope.run(() => useRendition(mediaId, ref(enabled)))!
  return { ...result, scope, mediaId }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
})
afterEach(() => vi.useRealTimers())

describe('useRendition', () => {
  it('polls until the optimised version is ready', async () => {
    rendition
      .mockResolvedValueOnce({ state: 'processing' })
      .mockResolvedValueOnce({ state: 'ready' })
    const r = mount('m1')
    await vi.advanceTimersByTimeAsync(0)
    expect(r.state.value).toBe('processing')

    await vi.advanceTimersByTimeAsync(3000)
    expect(r.state.value).toBe('ready')

    await vi.advanceTimersByTimeAsync(20000)
    expect(rendition).toHaveBeenCalledTimes(2)
    r.scope.stop()
  })

  it('follows the percentage and time left', async () => {
    rendition
      .mockResolvedValueOnce({ state: 'processing', progress: 12 })
      .mockResolvedValueOnce({ state: 'processing', progress: 55, etaSec: 80 })
    const r = mount('m1')
    await vi.advanceTimersByTimeAsync(0)
    expect(r.progress.value).toBe(12)
    expect(r.etaSec.value).toBeUndefined()

    await vi.advanceTimersByTimeAsync(3000)
    expect(r.progress.value).toBe(55)
    expect(r.etaSec.value).toBe(80)
    r.scope.stop()
  })

  it('reports the manifest once ready and clears it on another media', async () => {
    rendition.mockResolvedValue({
      state: 'ready',
      manifestUrl: 'https://cdn.example.com/cache/video/v/v.mpd',
    })
    const r = mount('m1')
    await vi.advanceTimersByTimeAsync(0)
    expect(r.manifestUrl.value).toBe('https://cdn.example.com/cache/video/v/v.mpd')

    rendition.mockResolvedValue({ state: 'processing' })
    r.mediaId.value = 'm2'
    await nextTick()
    await vi.advanceTimersByTimeAsync(0)
    expect(r.manifestUrl.value).toBe('')
    r.scope.stop()
  })

  it('does nothing for a photo', async () => {
    const r = mount('m1', false)
    await vi.advanceTimersByTimeAsync(10000)
    expect(rendition).not.toHaveBeenCalled()
    expect(r.state.value).toBe('none')
    r.scope.stop()
  })

  it('reports a failure and follows a new attempt after retry', async () => {
    rendition
      .mockResolvedValueOnce({ state: 'failed', error: 'MMedia answered 400' })
      .mockResolvedValueOnce({ state: 'processing' })
    reset.mockResolvedValue(undefined)
    const r = mount('m1')
    await vi.advanceTimersByTimeAsync(0)
    expect(r.state.value).toBe('failed')
    expect(r.error.value).toBe('MMedia answered 400')

    await r.retry()
    await vi.advanceTimersByTimeAsync(0)
    expect(reset).toHaveBeenCalledWith('m1')
    expect(r.state.value).toBe('processing')
    r.scope.stop()
  })

  it('starts over when another media is opened', async () => {
    rendition.mockResolvedValue({ state: 'ready' })
    const r = mount('m1')
    await vi.advanceTimersByTimeAsync(0)
    r.mediaId.value = 'm2'
    await nextTick()
    await vi.advanceTimersByTimeAsync(0)
    expect(rendition).toHaveBeenLastCalledWith('m2', expect.anything())
    r.scope.stop()
  })
})