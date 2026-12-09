import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SetupShell from '../SetupShell.vue'
import { useSetupStore } from '@/stores/setup'

const push = vi.fn<(to: unknown) => Promise<void>>(async () => {})
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

describe('SetupShell', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    push.mockClear()
  })

  it('Cancel skips the move: setup is done and Projects opens, not "You are all set"', async () => {
    const wrapper = mount(SetupShell, { props: { step: 1, title: 'Move your media' } })
    await wrapper.get('button').trigger('click')

    expect(useSetupStore().onboarded).toBe(true)
    expect(push).toHaveBeenCalledWith({ name: 'projects' })
  })

  it('has no Cancel once the wizard is over', () => {
    const wrapper = mount(SetupShell, { props: { step: 0, title: 'You are all set' } })
    expect(wrapper.text()).not.toContain('Cancel')
  })
})