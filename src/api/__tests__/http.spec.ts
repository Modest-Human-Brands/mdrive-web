import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createPinia, setActivePinia } from 'pinia'
import { ApiError, UNAUTHORIZED_EVENT, request } from '../http'
import { useAccessStore } from '@/stores/access'

describe('request', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    useAccessStore().save({ organizationId: 'org-1', userId: 'u', apiKey: 'secret' })
  })

  afterEach(() => vi.unstubAllGlobals())

  it('sends the api key, organization and user headers', async () => {
    const fetchMock = vi.fn<(...args: unknown[]) => Promise<Response>>(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)
    await request('/projects', { query: { status: 'Shoot', search: '' } })
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/projects?status=Shoot')
    expect(Object.fromEntries(new Headers(init.headers))).toMatchObject({
      'x-api-key': 'secret',
      'x-org-id': 'org-1',
      'x-user-id': 'u',
    })
  })

  const rejection = (status: number, field: string, code: string, message = 'Rejected') =>
    new Response(JSON.stringify({ message, data: { errors: [{ field, message, code }] } }), {
      status,
    })

  it('signals unauthorized on 401', async () => {
    vi.stubGlobal(
      'fetch',
      async () => new Response('{}', { status: 401, statusText: 'Unauthorized' }),
    )
    const listener = vi.fn<() => void>()
    window.addEventListener(UNAUTHORIZED_EVENT, listener)
    await expect(request('/projects')).rejects.toMatchObject({ status: 401 })
    window.removeEventListener(UNAUTHORIZED_EVENT, listener)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('keeps the server reason when access is rejected', async () => {
    const reason = 'This member is not a verified or active member of the organization.'
    vi.stubGlobal('fetch', async () => rejection(403, 'x-user-id', 'not_a_member', reason))
    const details: string[] = []
    const listener = (event: Event) => details.push((event as CustomEvent<string>).detail)
    window.addEventListener(UNAUTHORIZED_EVENT, listener)
    await expect(request('/projects')).rejects.toMatchObject({ message: reason })
    window.removeEventListener(UNAUTHORIZED_EVENT, listener)
    expect(details).toEqual([reason])
  })

  it('tells what to do instead of the bare status when saved details are stale', async () => {
    const answers: [Response, string][] = [
      [
        new Response(
          JSON.stringify({
            message: 'Bad Request',
            data: {
              errors: [
                { field: 'x-org-id', code: 'invalid_format', message: 'x-org-id must be …' },
              ],
            },
          }),
          { status: 400, statusText: 'Bad Request' },
        ),
        'The saved organization ID is not a Notion page ID (32 characters). Enter it again.',
      ],
      [
        rejection(404, 'x-org-id', 'organization_not_found', 'Not Found'),
        'No organization has this ID. Check it and enter it again.',
      ],
      [
        rejection(401, 'x-api-key', 'unauthorized', 'Unauthorized'),
        'The API key was not accepted. Enter it again.',
      ],
    ]
    for (const [answer, message] of answers) {
      vi.stubGlobal('fetch', async () => answer)
      await expect(request('/projects')).rejects.toMatchObject({ message })
    }
  })

  it('signs out only when the identity headers are rejected, not the action', async () => {
    const listener = vi.fn<() => void>()
    window.addEventListener(UNAUTHORIZED_EVENT, listener)
    const answers = [
      rejection(400, 'x-user-id', 'invalid_format'),
      rejection(404, 'x-org-id', 'organization_not_found'),
      rejection(403, 'x-user-id', 'team_only'),
      rejection(400, 'name', 'required'),
      new Response(JSON.stringify({ message: 'Invalid body' }), { status: 400 }),
    ]
    for (const answer of answers) {
      vi.stubGlobal('fetch', async () => answer)
      await expect(request('/projects')).rejects.toBeInstanceOf(ApiError)
    }
    window.removeEventListener(UNAUTHORIZED_EVENT, listener)
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('maps network failures to an ApiError', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('network')
    })
    await expect(request('/projects')).rejects.toBeInstanceOf(ApiError)
  })
})