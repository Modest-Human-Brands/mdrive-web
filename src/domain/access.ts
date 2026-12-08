import { z } from 'zod'

/** The API expects `x-org-id` and `x-user-id` to be Notion page ids: 32 hex characters, dashes optional. */
export function isNotionPageId(value: string): boolean {
  return /^[\da-f]{32}$/i.test(value.trim().replaceAll('-', ''))
}

const required = (message: string) => z.string().refine((value) => value.trim() !== '', message)

/**
 * The access form: all three details. The organization ID is the Notion page ID of the organization,
 * the member ID the Notion page ID of the caller's Organization Member row.
 */
export const accessFormSchema = z.object({
  organizationId: required('Enter your organization ID').refine(
    isNotionPageId,
    'Enter a valid organization ID: 32 characters, dashes optional',
  ),
  userId: required('Enter your member ID').refine(
    isNotionPageId,
    'Enter a valid member ID: 32 characters, dashes optional',
  ),
  apiKey: required('Enter your API key'),
})