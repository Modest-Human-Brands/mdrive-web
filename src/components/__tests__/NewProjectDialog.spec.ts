import { describe, expect, it } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'
import NewProjectDialog from '../NewProjectDialog.vue'

const mountDialog = (props = {}) =>
  mount(NewProjectDialog, { props: { open: true, busy: false, error: null, ...props } })

const form = () => document.querySelector<HTMLFormElement>('form')!
const field = (selector: string, value: string) => {
  const el = document.querySelector<HTMLInputElement>(selector)!
  el.value = value
  el.dispatchEvent(new Event('input'))
}

describe('NewProjectDialog', () => {
  it('is titled New collection', () => {
    const wrapper = mountDialog()
    expect(document.getElementById('new-project-title')?.textContent).toBe('New collection')
    expect(document.querySelector('button[type="submit"]')?.textContent?.trim()).toBe(
      'Create collection',
    )
    wrapper.unmount()
  })

  it('asks for a name before creating', async () => {
    const wrapper = mountDialog()
    form().dispatchEvent(new Event('submit', { cancelable: true }))
    await flushPromises()
    expect(document.body.textContent).toContain('Give the project a name.')
    expect(wrapper.emitted('create')).toBeUndefined()
    wrapper.unmount()
  })

  it('emits the trimmed name and the date', async () => {
    const wrapper = mountDialog()
    field('input[type="text"]', '  Spring shoot ')
    field('input[type="date"]', '2026-03-02')
    form().dispatchEvent(new Event('submit', { cancelable: true }))
    await flushPromises()
    expect(wrapper.emitted('create')).toEqual([['Spring shoot', '2026-03-02']])
    wrapper.unmount()
  })

  it('shows the server error', () => {
    const wrapper = mountDialog({ error: 'Only team members can do this' })
    expect(document.body.textContent).toContain('Only team members can do this')
    wrapper.unmount()
  })
})