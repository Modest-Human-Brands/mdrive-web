import { request } from './http'

/** How the API sees the caller: clients review and request release, team members release. */
export type AccessRole = 'client' | 'team'

/** The answer of `GET /api/access`, the same in every service. */
export interface Profile {
  organization: { id: string; slug: string }
  /** The Organization Member; `userId` is the Notion User page it links to, `role` its Role value, when set. */
  member: { id: string; userId: string | null; name: string | null; role: string | null }
  role: AccessRole
}

export const accessApi = {
  /** Verifies the saved details and returns the member behind them. */
  whoAmI: (signal?: AbortSignal) => request<Profile>('/access', { signal }),
}