import { config } from '@/config'
import { useAccessStore } from '@/stores/access'

/** Fired when the API rejects the saved access details; `detail` is the server's reason. */
export const UNAUTHORIZED_EVENT = 'mdrive:unauthorized'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type Query = Record<string, string | number | boolean | undefined>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Query
  body?: unknown
  signal?: AbortSignal
}

export function apiUrl(path: string, query?: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  const qs = params.toString()
  return `${config.apiBaseUrl}/api${path}${qs ? `?${qs}` : ''}`
}

async function serverReason(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as Partial<
      Record<'statusMessage' | 'statusText' | 'message', string>
    >
    return data.statusMessage || data.statusText || data.message || ''
  } catch {
    return '' // body was not JSON
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const { status } = response
  const reason = await serverReason(response)
  // 400 is an access problem only when it is about the identity headers.
  const rejected =
    status === 401 || status === 403 || (status === 400 && /x-(org|user)-id/.test(reason))
  if (rejected) {
    const message = reason || 'The server rejected your access details.'
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail: message }))
    return new ApiError(status, message)
  }
  return new ApiError(status, reason || response.statusText || `Request failed (${status})`)
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, signal } = options
  const access = useAccessStore()
  const headers: Record<string, string> = {
    'x-api-key': access.apiKey,
    'x-org-id': access.organizationId,
    'x-user-id': access.userId,
  }
  const init: RequestInit = { method, signal, headers }
  if (body !== undefined) {
    init.body = JSON.stringify(body)
    headers['Content-Type'] = 'application/json'
  }

  let response: Response
  try {
    response = await fetch(apiUrl(path, query), init)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }
  if (!response.ok) throw await toApiError(response)
  return (await response.json()) as T
}