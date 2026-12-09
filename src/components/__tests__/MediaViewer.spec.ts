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
const { default: VideoPlayer } = await import('../VideoPlayer.vue')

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

async function mountViewer(extra: Record<string, unknown> = {}) {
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
      ...extra,
    },
  })
  await flushPromises()
  return wrapper
}

const posted = () => create.mock.calls[0]![0] as Record<string, unknown>

/** Fires a pointer event at a client position (jsdom's pointer events carry no coordinates by themselves). */
async function pointer(w: { element: Element }, type: string, x: number, y: number) {
  w.element.dispatchEvent(
    new MouseEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true }),
  )
  await flushPromises()
}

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

  it('comments at a point or on a dragged area once comment mode is on, or on the whole file', async () => {
    const wrapper = await mountViewer()
    expect(wrapper.find('[data-test="composer"]').exists()).toBe(false)

    const stage = wrapper.get('[data-test="stage"]')
    stage.element.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect
    // Without the mode the picture takes no comments, and the bar button opens no composer.
    expect(wrapper.find('[data-test="comment-layer"]').exists()).toBe(false)
    await wrapper.get('button[aria-label="Add comment"]').trigger('click')
    expect(wrapper.find('[data-test="composer"]').exists()).toBe(false)
    expect(wrapper.get('button[aria-label="Add comment"]').attributes('aria-pressed')).toBe('true')

    const layer = wrapper.get('[data-test="comment-layer"]')
    await pointer(layer, 'pointerdown', 100, 25)
    await pointer(layer, 'pointerup', 100, 25)
    const composer = wrapper.get('[data-test="composer"]')
    await composer.get('input').setValue('here')
    await composer.trigger('submit')
    await flushPromises()
    expect(posted()).toMatchObject({ text: 'here', coordinates: { x: 50, y: 25 } })
    expect(wrapper.find('[data-test="composer"]').exists()).toBe(false)

    // A drag selects an area from its top-left corner.
    create.mockClear()
    await pointer(layer, 'pointerdown', 120, 60)
    await pointer(layer, 'pointermove', 40, 20)
    expect(wrapper.find('[data-test="drag-box"]').exists()).toBe(true)
    await pointer(layer, 'pointerup', 40, 20)
    const area = wrapper.get('[data-test="composer"]')
    await area.get('input').setValue('this part')
    await area.trigger('submit')
    await flushPromises()
    expect(posted()).toMatchObject({
      text: 'this part',
      coordinates: { x: 20, y: 20, w: 40, h: 40 },
    })

    create.mockClear()
    await wrapper.get('[data-test="whole-file"]').trigger('click')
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
    expect(wrapper.get('[data-test="pin-hint"]').text()).toContain('2 timecoded pins')
    // Both comments are marks on the player's own seek bar, even though no pin is drawn at 00:00.
    expect(wrapper.findComponent(VideoPlayer).props('marks')).toHaveLength(2)
    expect(wrapper.find('[data-test="seek-marks"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="comment"]').text()).toContain('00:07')
    // At 00:00 no timed pin is near, so none is drawn on the picture.
    expect(wrapper.findAll('[data-test="pin"]')).toHaveLength(0)

    const stage = wrapper.get('[data-test="stage"]')
    stage.element.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect
    // A plain click is left to the player; in comment mode the click pins.
    await stage.trigger('click', { clientX: 100, clientY: 50 })
    expect(wrapper.find('[data-test="composer"]').exists()).toBe(false)
    await wrapper.get('button[aria-label="Add comment"]').trigger('click')
    const layer = wrapper.get('[data-test="comment-layer"]')
    await pointer(layer, 'pointerdown', 100, 50)
    await pointer(layer, 'pointerup', 100, 50)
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

describe('MediaViewer team menu', () => {
  beforeEach(() => vi.clearAllMocks())

  it('has no menu for a client', async () => {
    const wrapper = await mountViewer()
    expect(wrapper.find('[aria-label="More actions"]').exists()).toBe(false)
  })

  it('offers Download, Move and Delete to the team', async () => {
    const wrapper = await mountViewer({ team: true })
    await wrapper.get('[aria-label="More actions"]').trigger('click')
    expect(wrapper.findAll('[role="menuitem"]').map((i) => i.text())).toEqual([
      'Download',
      'Move to project…',
      'Delete',
    ])
    // The file is not released, so Download is off.
    expect(wrapper.get('[role="menuitem"]').attributes('disabled')).toBeDefined()
  })

  it('asks the page to move the open file', async () => {
    const wrapper = await mountViewer({ team: true })
    await wrapper.get('[aria-label="More actions"]').trigger('click')
    await wrapper.findAll('[role="menuitem"]')[1]!.trigger('click')
    expect(wrapper.emitted('move')).toEqual([['m1']])
  })

  it('confirms in a card before asking to delete', async () => {
    const wrapper = await mountViewer({ team: true })
    await wrapper.get('[aria-label="More actions"]').trigger('click')
    await wrapper.findAll('[role="menuitem"]')[2]!.trigger('click')
    expect(wrapper.text()).toContain('Delete a.jpg')
    expect(wrapper.emitted('remove')).toBeUndefined()
    await wrapper.get('[aria-labelledby="delete-title"] form').trigger('submit')
    expect(wrapper.emitted('remove')).toEqual([['m1']])
  })

  it('switches a video to another quality from the gear menu', async () => {
    query.mockResolvedValue({ timelines: { v1: [] } })
    const wrapper = mount(MediaViewer, {
      props: {
        items: [
          {
            id: 'v1',
            url: '/poster.jpg',
            videoUrl: 'https://cdn.test/media/video/s_1280x720/clip.mp4',
            filename: 'clip.mp4',
            status: 'pending',
            type: 'video',
            metadata: { resolution: '1920 × 1080' },
          },
        ],
        mediaId: 'v1',
        projectName: 'P',
      },
    })
    await flushPromises()
    expect(wrapper.get('video').attributes('src')).toContain('s_1280x720')

    await wrapper.get('[aria-label="Quality"]').trigger('click')
    const items = wrapper.get('[data-test="quality-menu"]').findAll('[role="menuitemradio"]')
    expect(items.map((i) => i.text())).toEqual(['1080pSharpest', '720p', '480pSaves data'])
    expect(items[1]!.attributes('aria-checked')).toBe('true')

    await items[2]!.trigger('click')
    expect(wrapper.get('video').attributes('src')).toContain('s_854x480')
    expect(wrapper.find('[data-test="quality-menu"]').exists()).toBe(false)
  })

  it('has no quality gear on a picture', async () => {
    const wrapper = await mountViewer()
    expect(wrapper.find('[aria-label="Quality"]').exists()).toBe(false)
  })

  it('opens an Export as menu from Download on a photo and sends the pick', async () => {
    const wrapper = await mountViewer({
      items: [
        {
          id: 'm1',
          url: 'https://cdn.test/media/image/s_810x1080/m1',
          filename: 'a.jpg',
          status: 'release',
          type: 'photo',
          sizeBytes: 4_300_000,
          metadata: {},
        },
      ],
    })
    await wrapper.get('[aria-label="Download"]').trigger('click')
    const rows = wrapper.get('[data-test="export-menu"]').findAll('[role="menuitem"]')
    expect(rows.map((r) => r.text())).toEqual([
      'OriginalJPG · 4.1 MB',
      'Web sizeJPG · 2048 px',
      'WebPSmaller file',
      'AVIFSmallest file',
    ])
    await rows[2]!.trigger('click')
    expect(wrapper.emitted('export')).toEqual([['m1', 'webp']])
    expect(wrapper.find('[data-test="export-menu"]').exists()).toBe(false)

    await wrapper.get('[aria-label="Download"]').trigger('click')
    await wrapper.findAll('[role="menuitem"]')[0]!.trigger('click')
    expect(wrapper.emitted('download')).toEqual([['m1']])
  })

  it('downloads a video directly, with no menu', async () => {
    const wrapper = await mountViewer({
      items: [
        {
          id: 'm1',
          url: '/p.jpg',
          videoUrl: 'https://cdn.test/media/video/s_1280x720/m1',
          filename: 'a.mp4',
          status: 'release',
          type: 'video',
          metadata: {},
        },
      ],
    })
    await wrapper.get('[aria-label="Download"]').trigger('click')
    expect(wrapper.find('[data-test="export-menu"]').exists()).toBe(false)
    expect(wrapper.emitted('download')).toEqual([['m1']])
  })
})