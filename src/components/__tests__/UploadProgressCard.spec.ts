import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  createBatch: vi.fn<(...args: unknown[]) => unknown>(),
  batchStatus: vi.fn<(...args: unknown[]) => unknown>(),
}))
vi.mock('@/api/uploads', () => ({
  uploadsApi: api,
  putFile: vi.fn<(...args: unknown[]) => unknown>(),
}))

import UploadProgressCard from '@/components/UploadProgressCard.vue'
import { useUploadsStore } from '@/stores/uploads'

function file(name: string) {
  return new File(['x'], name, { type: 'image/jpeg' })
}

describe('UploadProgressCard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  function setup() {
    const uploads = useUploadsStore()
    const uploader = uploads.forProject('p1')
    const [a, b, c] = uploader.add([file('a.jpg'), file('b.jpg'), file('c.jpg')]) as [
      (typeof uploader.entries.value)[number],
      (typeof uploader.entries.value)[number],
      (typeof uploader.entries.value)[number],
    ]
    a.status = 'failed'
    a.error = 'Network error'
    b.status = 'uploading'
    b.progress = 62
    c.status = 'done'
    uploads.cardOpen = true
    return { uploads, uploader, a, b, c, wrapper: mount(UploadProgressCard) }
  }

  it('lists every file with its stage and action', () => {
    const { wrapper } = setup()
    const rows = wrapper.findAll('[data-test="card-file"]')
    expect(rows).toHaveLength(3)
    expect(rows[0]!.text()).toContain('Upload failed')
    expect(rows[0]!.text()).toContain('Network error')
    expect(rows[0]!.text()).toContain('Retry')
    expect(rows[1]!.text()).toContain('Uploading 62%')
    expect(rows[1]!.text()).toContain('Cancel')
    expect(rows[2]!.text()).toContain('Uploaded')
    expect(rows[2]!.text()).toContain('Remove')
  })

  it('retries a failed file from the card', async () => {
    const { wrapper, uploader, a } = setup()
    api.createBatch.mockResolvedValue({ batchId: 'b', uploads: [] })
    await wrapper.get('[aria-label="Retry a.jpg"]').trigger('click')
    expect(api.createBatch).toHaveBeenCalledWith('p1', [
      expect.objectContaining({ filename: 'a.jpg' }),
    ])
    expect(uploader.entries.value).toContain(a)
  })

  it('cancels a file from the card', async () => {
    const { wrapper, uploader } = setup()
    await wrapper.get('[aria-label="Cancel b.jpg"]').trigger('click')
    expect(uploader.entries.value.map((e) => e.file.name)).toEqual(['a.jpg', 'c.jpg'])
  })
})