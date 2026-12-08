import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAccessStore } from '@/stores/access'
import AnalyticsView from '../AnalyticsView.vue'

const whoAmI = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())
vi.mock('@/api/access', () => ({ accessApi: { whoAmI } }))

async function open(role: 'team' | 'client') {
  setActivePinia(createPinia())
  whoAmI.mockResolvedValue({
    role,
    organization: { id: 'org', slug: 'acme' },
    member: { id: 'member', userId: null, name: 'Ravi', role: null },
  })
  const access = useAccessStore()
  access.save({ organizationId: 'o', userId: 'u'.repeat(32), apiKey: 'k' })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/analytics', component: AnalyticsView },
      { path: '/projects', name: 'projects', component: { template: '<p>projects</p>' } },
    ],
  })
  await router.push('/analytics')
  const wrapper = mount(AnalyticsView, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

describe('AnalyticsView', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the figures to the team and switches the range', async () => {
    const { wrapper } = await open('team')
    expect(wrapper.findAll('[data-test="metric"]')[0]!.text()).toBe('3,842')
    expect(wrapper.findAll('[data-test="chart"] span')).toHaveLength(30)
    await wrapper.findAll('[role="tab"]')[0]!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Last 7 days')
    expect(wrapper.findAll('[data-test="chart"] span')).toHaveLength(7)
  })

  it('sends a client back to the projects', async () => {
    const { router } = await open('client')
    expect(router.currentRoute.value.name).toBe('projects')
  })
})