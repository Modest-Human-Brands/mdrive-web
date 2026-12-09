import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/api/uploads', () => ({
  uploadsApi: {
    createBatch: vi.fn<(...args: unknown[]) => unknown>(),
    batchStatus: vi.fn<(...args: unknown[]) => unknown>(),
  },
  putFile: vi.fn<(...args: unknown[]) => unknown>(),
}))

import UploadDialog from '@/components/UploadDialog.vue'
import { useUploadsStore } from '@/stores/uploads'

describe('UploadDialog', () => {
  beforeEach(() => setActivePinia(createPinia()))

  function open() {
    return mount(UploadDialog, {
      props: { open: true, projectId: 'p1', projectName: 'Shoot' },
      global: { stubs: { teleport: true } },
    })
  }

  it('moves a failed file to the progress card when closed', async () => {
    const uploads = useUploadsStore()
    const [entry] = uploads.forProject('p1').add([new File(['x'], 'a.jpg', { type: 'image/jpeg' })])
    entry!.status = 'failed'
    const wrapper = open()
    await wrapper.get('[aria-label="Close"]').trigger('click')
    expect(uploads.cardOpen).toBe(true)
  })

  it('forgets finished files when closed', async () => {
    const uploads = useUploadsStore()
    const [entry] = uploads.forProject('p1').add([new File(['x'], 'a.jpg', { type: 'image/jpeg' })])
    entry!.status = 'done'
    const wrapper = open()
    await wrapper.get('[aria-label="Close"]').trigger('click')
    expect(uploads.cardOpen).toBe(false)
    expect(uploads.entries).toHaveLength(0)
  })

  it('only queues picked files until Upload is pressed', async () => {
    const uploads = useUploadsStore()
    const wrapper = open()
    const input = wrapper.get('[data-test="file-input"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })],
      configurable: true,
    })
    await input.trigger('change')
    const [entry] = uploads.forProject('p1').entries.value
    expect(entry!.status).toBe('ready')
    expect(wrapper.get('[data-test="upload"]').attributes('disabled')).toBeUndefined()
  })

  it('starts the queued files and closes on Upload', async () => {
    const uploads = useUploadsStore()
    const uploader = uploads.forProject('p1')
    uploader.add([new File(['x'], 'a.jpg', { type: 'image/jpeg' })])
    const start = vi.spyOn(uploader, 'start').mockResolvedValue(undefined)
    const wrapper = open()
    await wrapper.get('[data-test="upload"]').trigger('click')
    expect(start).toHaveBeenCalledOnce()
    expect(start.mock.calls[0]![0]).toHaveLength(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('drops queued files that never started when closed', async () => {
    const uploads = useUploadsStore()
    uploads.forProject('p1').add([new File(['x'], 'a.jpg', { type: 'image/jpeg' })])
    const wrapper = open()
    await wrapper.get('[aria-label="Close"]').trigger('click')
    expect(uploads.forProject('p1').entries.value).toHaveLength(0)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})