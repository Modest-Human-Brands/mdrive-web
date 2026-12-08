import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { createPinia, setActivePinia } from 'pinia'
import { vi } from 'vite-plus/test'

const whoAmI = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())
vi.mock('@/api/access', () => ({ accessApi: { whoAmI } }))
import { useAccessStore } from '../access'

describe('access store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('is not configured until all three values are set', () => {
    const access = useAccessStore()
    expect(access.isConfigured).toBe(false)
    access.save({ organizationId: 'org', userId: '', apiKey: 'k' })
    expect(access.isConfigured).toBe(false)
    access.save({ organizationId: ' org ', userId: 'u', apiKey: 'k' })
    expect(access.isConfigured).toBe(true)
    expect(access.organizationId).toBe('org')
  })

  it('persists and restores values', () => {
    useAccessStore().save({ organizationId: 'org', userId: 'u', apiKey: 'k' })
    setActivePinia(createPinia())
    expect(useAccessStore().apiKey).toBe('k')
  })

  it('loads who the API says is signed in', async () => {
    whoAmI.mockResolvedValueOnce({
      organization: { id: 'org', slug: 'org' },
      member: { id: 'u', userId: null, name: 'Sarah Connor', role: 'Editor' },
      role: 'team',
    })
    const access = useAccessStore()
    expect(await access.loadProfile()).toBeNull()
    expect(access.profile?.member.name).toBe('Sarah Connor')
    expect(access.isTeam).toBe(true)
    access.clear()
    expect(access.profile).toBeNull()
  })

  it('returns the reason when the profile cannot be loaded', async () => {
    const { ApiError } = await import('@/api/http')
    whoAmI.mockRejectedValueOnce(new ApiError(403, 'Not a member of this organization'))
    const access = useAccessStore()
    expect(await access.loadProfile()).toBe('Not a member of this organization')
    expect(access.profile).toBeNull()
    expect(access.isTeam).toBe(false)
  })

  it('clears values', () => {
    const access = useAccessStore()
    access.save({ organizationId: 'org', userId: 'u', apiKey: 'k' })
    access.clear()
    expect(access.isConfigured).toBe(false)
    setActivePinia(createPinia())
    expect(useAccessStore().organizationId).toBe('')
  })
})