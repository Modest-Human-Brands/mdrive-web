import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { ref } from 'vue'

const setStatusApi = vi.fn<(...args: unknown[]) => unknown>()
const removeApi = vi.fn<(...args: unknown[]) => unknown>()
const moveApi = vi.fn<(...args: unknown[]) => unknown>()
const downloads = vi.fn<(...args: unknown[]) => unknown>()
const get = vi.fn<(...args: unknown[]) => unknown>()
const media = vi.fn<(...args: unknown[]) => unknown>()

vi.mock('@/api/media', () => ({
  mediaApi: { setStatus: setStatusApi, downloads, remove: removeApi, move: moveApi },
}))
vi.mock('@/api/projects', () => ({ projectsApi: { get, media } }))

const { useProjectMedia } = await import('../useProjectMedia')

const item = (id: string, status: string) => ({
  id,
  url: 'u',
  filename: `${id}.jpg`,
  status,
  type: 'photo',
  metadata: {},
})

async function setup() {
  media.mockResolvedValue({ data: [item('m1', 'pending')], totalItems: 1 })
  get.mockResolvedValue({ id: 'p1', mediaSummary: { breakdown: {} } })
  const m = useProjectMedia(ref('p1'))
  await m.load()
  return m
}

describe('useProjectMedia actions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('updates status optimistically and refreshes the summary', async () => {
    const m = await setup()
    setStatusApi.mockResolvedValue({ success: true, updatedCount: 1 })
    await m.setStatus('m1', 'approved')
    expect(setStatusApi).toHaveBeenCalledWith(['m1'], 'approved')
    expect(m.items.value[0]!.status).toBe('approved')
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('rolls back and reports when the update fails', async () => {
    const m = await setup()
    setStatusApi.mockRejectedValue(new Error('boom'))
    await m.setStatus('m1', 'rejected')
    expect(m.items.value[0]!.status).toBe('pending')
    expect(m.actionError.value).toBe('Something went wrong. Try again.')
  })

  it('keeps loading pages until a deep-linked item appears', async () => {
    media.mockResolvedValueOnce({ data: [item('m1', 'pending')], totalItems: 3 })
    get.mockResolvedValue({ id: 'p1', mediaSummary: { breakdown: {} } })
    const m = useProjectMedia(ref('p1'))
    await m.load()
    media.mockResolvedValueOnce({ data: [item('m2', 'pending')], totalItems: 3 })
    media.mockResolvedValueOnce({ data: [item('m3', 'pending')], totalItems: 3 })
    await m.ensureLoaded('m3')
    expect(m.items.value.map((i) => i.id)).toEqual(['m1', 'm2', 'm3'])
    expect(media).toHaveBeenCalledTimes(3)
  })

  it('starts a download per presigned asset', async () => {
    const m = await setup()
    downloads.mockResolvedValue({
      assets: [{ mediaId: 'm1', filename: 'a.jpg', downloadUrl: 'https://r2/x' }],
      expiresIn: 3600,
    })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await m.download(['m1'])
    expect(downloads).toHaveBeenCalledWith('p1', ['m1'])
    expect(click).toHaveBeenCalledTimes(1)
    click.mockRestore()
  })

  it('exports a photo through the image route under a new extension, and says when it fails', async () => {
    const m = await setup()
    m.items.value = [{ ...m.items.value[0]!, url: 'https://x/media/image/s_810x1080/m1' }]
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    URL.createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:x')
    URL.revokeObjectURL = vi.fn<(url: string) => void>()
    const fetched = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('img', { status: 200 }))
    await m.exportAs('m1', 'webp')
    expect(fetched).toHaveBeenCalledWith('https://x/media/image/f_webp/m1', expect.anything())
    expect(click).toHaveBeenCalledTimes(1)
    expect(m.actionError.value).toBeNull()

    fetched.mockResolvedValue(new Response('no', { status: 500 }))
    await m.exportAs('m1', 'avif')
    expect(m.actionError.value).toContain('Could not export')
    expect(click).toHaveBeenCalledTimes(1)
    click.mockRestore()
    fetched.mockRestore()
  })
})

describe('useProjectMedia delete and move', () => {
  beforeEach(() => vi.clearAllMocks())

  it('deletes, then reloads the list and counts', async () => {
    const m = await setup()
    removeApi.mockResolvedValue({ success: true, updatedCount: 1 })
    media.mockResolvedValue({ data: [], totalItems: 0 })
    expect(await m.remove(['m1'])).toBe(true)
    expect(removeApi).toHaveBeenCalledWith(['m1'])
    expect(m.items.value).toEqual([])
    expect(m.working.value).toBe(false)
  })

  it('moves to the chosen project', async () => {
    const m = await setup()
    moveApi.mockResolvedValue({ success: true, updatedCount: 1 })
    expect(await m.move(['m1'], 'p2')).toBe(true)
    expect(moveApi).toHaveBeenCalledWith(['m1'], 'p2')
  })

  it('keeps the list and reports when the server refuses', async () => {
    const m = await setup()
    removeApi.mockRejectedValue(new Error('boom'))
    expect(await m.remove(['m1'])).toBe(false)
    expect(m.items.value).toHaveLength(1)
    expect(m.actionError.value).toBe('Something went wrong. Try again.')
  })
})