import { FetchError, ofetch } from 'ofetch'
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

/**
 * The app's one HTTP client. ofetch serialises JSON bodies, builds the query string and throws
 * FetchError on a non-2xx status (mapped to ApiError in `request`). Bodies are read as JSON
 * whatever the content type says, as the API always answers JSON. Its default retry stays: one
 * retry for GET/HEAD only, never for writes.
 */
export const http = ofetch.create({
  timeout: 60_000,
  onRequestError({ error }) {
    // Callers tell a cancelled request apart by its DOMException, so let it through unwrapped.
    if (error.name === 'AbortError' || error.name === 'TimeoutError') throw error
  },
})

/** Empty filters are left out of the query string. */
function cleanQuery(query?: Query): Query | undefined {
  if (!query) return undefined
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value !== ''))
}

function serverReason(data: unknown): string {
  if (!data || typeof data !== 'object') return '' // body was not JSON
  const body = data as Partial<Record<'statusMessage' | 'statusText' | 'message', string>>
  return body.statusMessage || body.statusText || body.message || ''
}

/** Error codes of the identity headers that mean the saved details are wrong, not the request. */
const ACCESS_CODES = new Set([
  'required',
  'invalid_format',
  'organization_not_found',
  'not_a_member',
])
const ACCESS_FIELDS = new Set(['x-api-key', 'x-org-id', 'x-user-id'])

type FieldError = { field?: string; code?: string; message?: string }

function firstError(data: unknown): FieldError | undefined {
  return (data as { data?: { errors?: FieldError[] } } | null)?.data?.errors?.[0]
}

/** What to tell someone whose saved details were rejected, by `field:code`: what is wrong and what to do. */
const ACCESS_MESSAGES: Record<string, string> = {
  'x-api-key:unauthorized': 'The API key was not accepted. Enter it again.',
  'x-org-id:required': 'The organization ID is missing. Enter it again.',
  'x-org-id:invalid_format':
    'The saved organization ID is not a Notion page ID (32 characters). Enter it again.',
  'x-org-id:organization_not_found': 'No organization has this ID. Check it and enter it again.',
  'x-user-id:required': 'The member ID is missing. Enter it again.',
  'x-user-id:invalid_format':
    'The saved member ID is not a Notion page ID (32 characters). Enter it again.',
}

/** True when the API rejected who is calling (sign out), not what was asked (e.g. a team-only action). */
export function isAccessRejected(status: number, data: unknown): boolean {
  if (status === 401) return true
  const error = firstError(data)
  return !!error && ACCESS_FIELDS.has(error.field ?? '') && ACCESS_CODES.has(error.code ?? '')
}

/**
 * The message for rejected access: a known case says what to do, otherwise the API's own sentence for the field
 * (e.g. not a member), then its generic reason. The generic one alone ("Bad Request") tells nobody what to fix.
 */
function accessMessage(data: unknown, reason: string): string {
  const error = firstError(data)
  return (
    ACCESS_MESSAGES[`${error?.field}:${error?.code}`] ||
    error?.message ||
    reason ||
    'The server rejected your access details.'
  )
}

function toApiError(status: number, statusText: string, data: unknown): ApiError {
  const reason = serverReason(data)
  const rejected = isAccessRejected(status, data)
  if (rejected) {
    const message = accessMessage(data, reason)
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail: message }))
    return new ApiError(status, message)
  }
  return new ApiError(status, reason || statusText || `Request failed (${status})`)
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, signal } = options
  const access = useAccessStore()
  try {
    return await http<T>(path, {
      baseURL: `${config.apiBaseUrl}/api`,
      method,
      query: cleanQuery(query),
      body: body as Record<string, unknown> | undefined,
      signal,
      responseType: 'json',
      headers: {
        'x-api-key': access.apiKey,
        'x-org-id': access.organizationId,
        'x-user-id': access.userId,
      },
    })
  } catch (error) {
    if (!(error instanceof FetchError)) throw error
    if (!error.response) {
      throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
    }
    throw toApiError(error.response.status, error.response.statusText, error.data)
  }
}