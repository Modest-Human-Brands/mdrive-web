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
})