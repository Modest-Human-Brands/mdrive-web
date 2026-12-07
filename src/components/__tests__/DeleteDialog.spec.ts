import { describe, expect, it } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import DeleteDialog from '../DeleteDialog.vue'

const mountDialog = (props = {}) =>
  mount(DeleteDialog, {
    props: {
      open: true,
      count: 1,
      filename: 'a.jpg',
      busy: false,
      error: null,
      floating: true,
      ...props,
    },
  })

describe('DeleteDialog', () => {
  it('names the file and warns about the client', () => {
    const wrapper = mountDialog()
    expect(wrapper.text()).toContain('Delete a.jpg')
    expect(wrapper.text()).toContain('including the client')
  })

  it('counts the files when several are deleted', () => {
    const wrapper = mountDialog({ count: 3, filename: undefined })
    expect(wrapper.text()).toContain('Delete 3 files')
  })

  it('confirms with the Delete button and cancels with Cancel', async () => {
    const wrapper = mountDialog()
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    await wrapper.get('button[type="button"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('does not confirm twice while busy, and shows the error', async () => {
    const wrapper = mountDialog({ busy: true, error: 'Only team members can do this' })
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.text()).toContain('Only team members can do this')
  })
})