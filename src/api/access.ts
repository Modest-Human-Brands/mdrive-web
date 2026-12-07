import { request } from './http'

/** How the API sees the caller: clients review and request release, team members release. */
export type AccessRole = 'client' | 'team'

export interface Profile {
  organization: { id: string }
  user: { id: string; name: string | null }
  role: AccessRole
  /** The member's Role value in Notion, when set */
  memberRole: string | null
}

export const accessApi = {
  /** Verifies the saved details and returns the member behind them. */
  whoAmI: (signal?: AbortSignal) => request<Profile>('/access', { signal }),
}