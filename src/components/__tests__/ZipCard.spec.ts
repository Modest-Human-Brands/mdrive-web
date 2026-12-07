import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ZipCard from '@/components/ZipCard.vue'
import { useZipStore } from '@/stores/zip'

function mountCard(seconds: number | null) {
  const zip = useZipStore()
  zip.job = {
    jobId: 'z',
    state: 'ready',
    fileCount: 2,
    url: 'http://x/z',
    ...(seconds === null
      ? {}
      : { availableUntil: new Date(Date.now() + seconds * 1000).toISOString() }),
  }
  zip.name = 'Shoot'
  return { zip, wrapper: mount(ZipCard) }
}

describe('ZipCard', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('shows how long the zip stays available', () => {
    const { wrapper } = mountCard(86340 + 30)
    expect(wrapper.text()).toContain('Available for 23 h 59 min.')
  })

  it('warns when the zip is about to expire', () => {
    const { wrapper } = mountCard(4 * 60 + 30)
    expect(wrapper.text()).toContain('Expires in 4 min. Save it now.')
  })

  it('falls back to the link lifetime without an end time', () => {
    const { zip, wrapper } = mountCard(null)
    zip.job!.expiresIn = 3600
    return wrapper.vm.$nextTick().then(() => {
      expect(wrapper.text()).toContain('The link is valid for 1 hour.')
    })
  })

  it('offers to prepare an expired zip again', async () => {
    const { zip, wrapper } = mountCard(60)
    zip.job!.availableUntil = new Date(Date.now() - 1000).toISOString()
    zip.now = Date.now()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Zip expired')
    expect(wrapper.text()).toContain('This zip is no longer available.')
    expect(wrapper.text()).toContain('Prepare again')
    expect(wrapper.text()).not.toContain('Save zip')
  })
})