import { z } from 'zod'

/** The API expects `x-user-id` to be a Notion User page id: 32 hex characters, dashes optional. */
export function isNotionPageId(value: string): boolean {
  return /^[\da-f]{32}$/i.test(value.trim().replaceAll('-', ''))
}

const required = (message: string) => z.string().refine((value) => value.trim() !== '', message)

/** The access form: all three details, with a user id shaped like a Notion page id. */
export const accessFormSchema = z.object({
  organizationId: required('Enter your organization ID'),
  userId: required('Enter your user ID').refine(
    isNotionPageId,
    'Use the id of your page in the Notion User database: 32 characters',
  ),
  apiKey: required('Enter your API key'),
})