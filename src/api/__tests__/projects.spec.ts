import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createPinia, setActivePinia } from 'pinia'
import { useAccessStore } from '@/stores/access'

vi.mock('@/config', () => ({
  config: { apiBaseUrl: 'https://drive-api.example.com', siteUrl: '' },
}))

const { projectsApi } = await import('../projects')

const media = (extra = {}) => ({
  id: 'm1',
  url: '/media/image/s_810x1080/photo-001',
  filename: 'a.png',
  status: 'release',
  type: 'photo',
  metadata: {},
  ...extra,
})

describe('projectsApi media URLs', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    useAccessStore().save({ organizationId: 'org-1', userId: 'u', apiKey: 'secret' })
  })

  afterEach(() => vi.unstubAllGlobals())

  it('puts the API address before the paths of a project’s files', async () => {
    const video = media({
      id: 'm2',
      url: '/media/image/s_810x1080/clip-001?exp=1&sig=x',
      videoUrl: '/media/video/s_1920x1080/clip-001?exp=1&sig=x',
    })
    vi.stubGlobal(
      'fetch',
      async () =>
        new Response(JSON.stringify({ data: [media(), video], totalItems: 2 }), { status: 200 }),
    )

    const { data } = await projectsApi.media('p1')

    expect(data[0]!.url).toBe('https://drive-api.example.com/media/image/s_810x1080/photo-001')
    expect(data[1]!.url).toBe(
      'https://drive-api.example.com/media/image/s_810x1080/clip-001?exp=1&sig=x',
    )
    expect(data[1]!.videoUrl).toBe(
      'https://drive-api.example.com/media/video/s_1920x1080/clip-001?exp=1&sig=x',
    )
    expect(data[0]).not.toHaveProperty('videoUrl')
  })

  it('does the same for one file, and leaves an absolute link alone', async () => {
    vi.stubGlobal(
      'fetch',
      async () =>
        new Response(
          JSON.stringify({ ...media({ url: 'https://cdn.example.com/a.png' }), exif: null }),
          { status: 200 },
        ),
    )

    expect((await projectsApi.mediaDetail('m1')).url).toBe('https://cdn.example.com/a.png')
  })
})