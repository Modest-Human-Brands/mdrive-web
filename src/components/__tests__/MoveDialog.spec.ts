import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'

const list = vi.fn<(...args: unknown[]) => unknown>()
vi.mock('@/api/projects', () => ({ projectsApi: { list } }))

const { default: MoveDialog } = await import('../MoveDialog.vue')

const project = (id: string, title: string) => ({
  id,
  slug: id,
  title,
  date: '2026-01-01',
  status: 'Shoot',
  mediaCount: { photo: 2, video: 0 },
  awaitingReview: 0,
  previewImages: [],
})

async function mountDialog(props = {}) {
  list.mockResolvedValue({
    data: [project('p1', 'Current'), project('p2', 'Autumn Lookbook'), project('p3', 'Monsoon')],
    totalItems: 3,
    totals: { projects: 3, awaitingReview: 0 },
  })
  const wrapper = mount(MoveDialog, {
    props: { open: true, count: 3, currentProjectId: 'p1', busy: false, error: null, ...props },
  })
  await flushPromises()
  return wrapper
}

const text = () => document.body.textContent ?? ''
const radios = () => [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
const submit = () =>
  document.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))

describe('MoveDialog', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists the other projects and not the current one', async () => {
    const wrapper = await mountDialog()
    expect(text()).toContain('Move 3 files to another project')
    expect(text()).toContain('Autumn Lookbook')
    expect(text()).not.toContain('Current')
    wrapper.unmount()
  })

  it('does not move until a project is chosen, then sends its id', async () => {
    const wrapper = await mountDialog()
    submit()
    await flushPromises()
    expect(wrapper.emitted('move')).toBeUndefined()
    radios()[0]!.click()
    await flushPromises()
    submit()
    await flushPromises()
    expect(wrapper.emitted('move')).toEqual([['p2']])
    wrapper.unmount()
  })

  it('narrows the list by the search text', async () => {
    const wrapper = await mountDialog()
    const input = document.querySelector<HTMLInputElement>('input[type="search"]')!
    input.value = 'mon'
    input.dispatchEvent(new Event('input'))
    await flushPromises()
    expect(text()).toContain('Monsoon')
    expect(text()).not.toContain('Autumn')
    wrapper.unmount()
  })

  it('shows the server error', async () => {
    const wrapper = await mountDialog({ error: 'Target project not found' })
    expect(text()).toContain('Target project not found')
    wrapper.unmount()
  })
})