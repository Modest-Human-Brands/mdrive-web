import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const query = vi.fn<(...args: unknown[]) => unknown>()
const create = vi.fn<(...args: unknown[]) => unknown>()

vi.mock('@/api/comments', () => ({ commentsApi: { query, create } }))
vi.mock('@/api/projects', () => ({
  projectsApi: { mediaDetail: () => Promise.reject(new Error('offline')) },
}))

const { default: MediaViewer } = await import('../MediaViewer.vue')

const comment = (commentId: string, name: string, minute: number, extra = {}) => ({
  commentId,
  parentId: null,
  text: `text ${commentId}`,
  coordinates: null,
  author: { name, role: 'Client' },
  createdAt: `2026-05-10T10:0${minute}:00Z`,
  replies: [],
  ...extra,
})

async function mountViewer() {
  query.mockResolvedValue({
    timelines: {
      m1: [
        comment('c1', 'Sarah', 1, {
          coordinates: { x: 20, y: 30 },
          replies: [comment('r1', 'Aarav', 3)],
        }),
        comment('c2', 'Noor', 2),
      ],
    },
  })
  create.mockResolvedValue({ comments: [] })
  const wrapper = mount(MediaViewer, {
    props: {
      items: [
        {
          id: 'm1',
          url: '/a.jpg',
          filename: 'a.jpg',
          status: 'pending',
          type: 'photo',
          metadata: {},
        },
      ],
      mediaId: 'm1',
      projectName: 'P',
    },
  })
  await flushPromises()
  return wrapper
}

const posted = () => create.mock.calls[0]![0] as Record<string, unknown>

describe('MediaViewer comments', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('lists replies in time order and answers the latest thread by default', async () => {
    const wrapper = await mountViewer()
    const rows = wrapper.findAll('[data-test="comment"]').map((r) => r.text())
    expect(rows).toHaveLength(3)
    expect(rows[2]).toContain('text r1')
    expect(wrapper.text()).toContain('Reply to Sarah')

    await wrapper.findAll('[data-test="comment"] button')[1]!.trigger('click')
    expect(wrapper.text()).toContain('Reply to Noor')
    const form = wrapper.get('aside form')
    await form.get('input').setValue('ok')
    await form.trigger('submit')
    await flushPromises()
    expect(posted()).toMatchObject({ text: 'ok', parentId: 'c2', coordinates: null })
  })

  it('previews a pin on hover and replies from its popover', async () => {
    const wrapper = await mountViewer()
    const pin = wrapper.get('[data-test="pin"]')
    await pin.trigger('mouseenter')
    expect(wrapper.get('[data-test="pin-preview"]').text()).toContain('text c1')
    await pin.trigger('click')
    expect(wrapper.find('[data-test="pin-preview"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="pending-pin"]').exists()).toBe(false)

    const thread = wrapper.get('[data-test="thread"]')
    await thread.get('input').setValue('agreed')
    await thread.get('form').trigger('submit')
    await flushPromises()
    expect(posted()).toMatchObject({ text: 'agreed', parentId: 'c1' })
  })

  it('comments at a new pin, or on the whole file from the viewer bar', async () => {
    const wrapper = await mountViewer()
    expect(wrapper.find('[data-test="composer"]').exists()).toBe(false)

    const stage = wrapper.get('[data-test="stage"]')
    stage.element.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect
    await stage.trigger('click', { clientX: 100, clientY: 25 })
    const composer = wrapper.get('[data-test="composer"]')
    await composer.get('input').setValue('here')
    await composer.trigger('submit')
    await flushPromises()
    expect(posted()).toMatchObject({ text: 'here', coordinates: { x: 50, y: 25 } })
    expect(wrapper.find('[data-test="composer"]').exists()).toBe(false)

    create.mockClear()
    await wrapper.get('button[aria-label="Add comment"]').trigger('click')
    const general = wrapper.get('[data-test="composer"]')
    await general.get('input').setValue('overall')
    await general.trigger('submit')
    await flushPromises()
    expect(posted()).toMatchObject({ text: 'overall', coordinates: null })
  })

  it('shows timecoded pins on a video and sends the second with a new comment', async () => {
    query.mockResolvedValue({
      timelines: {
        v1: [
          comment('t1', 'Sarah', 1, { coordinates: { x: 20, y: 30 }, timecodeSec: 7 }),
          comment('t2', 'Noor', 2, { coordinates: { x: 60, y: 40 }, timecodeSec: 31 }),
        ],
      },
    })
    create.mockResolvedValue({ comments: [] })
    const wrapper = mount(MediaViewer, {
      props: {
        items: [
          {
            id: 'v1',
            url: '/poster.jpg',
            videoUrl: '/clip.mp4',
            filename: 'clip.mp4',
            status: 'pending',
            type: 'video',
            metadata: {},
          },
        ],
        mediaId: 'v1',
        projectName: 'P',
      },
    })
    await flushPromises()

    expect(wrapper.get('video').attributes('src')).toBe('/clip.mp4')
    expect(wrapper.findAll('[data-test="scrub-mark"]')).toHaveLength(2)
    expect(wrapper.get('[data-test="scrub-bar"]').text()).toContain('2 timecoded pins')
    expect(wrapper.get('[data-test="comment"]').text()).toContain('00:07')
    // At 00:00 no timed pin is near, so none is drawn on the picture.
    expect(wrapper.findAll('[data-test="pin"]')).toHaveLength(0)

    const stage = wrapper.get('[data-test="stage"]')
    stage.element.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect
    await stage.trigger('click', { clientX: 100, clientY: 50 })
    const composer = wrapper.get('[data-test="composer"]')
    await composer.get('input').setValue('cut here')
    await composer.trigger('submit')
    await flushPromises()
    expect(posted()).toMatchObject({
      text: 'cut here',
      coordinates: { x: 50, y: 50 },
      timecodeSec: 0,
    })
  })
})