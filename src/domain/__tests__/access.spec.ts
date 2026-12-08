import { describe, expect, it } from 'vite-plus/test'
import { accessFormSchema, isNotionPageId } from '../access'

describe('isNotionPageId', () => {
  it('accepts 32 hex characters, with or without dashes', () => {
    expect(isNotionPageId('0123456789abcdef0123456789ABCDEF')).toBe(true)
    expect(isNotionPageId(' 01234567-89ab-cdef-0123-456789abcdef ')).toBe(true)
  })

  it('rejects names, short ids and other characters', () => {
    expect(isNotionPageId('Sarah')).toBe(false)
    expect(isNotionPageId('0123456789abcdef')).toBe(false)
    expect(isNotionPageId('z123456789abcdef0123456789abcdef')).toBe(false)
  })
})
describe('accessFormSchema', () => {
  const id = '0123456789abcdef0123456789abcdef'

  it('accepts Notion page IDs for the organization and the member', () => {
    expect(
      accessFormSchema.safeParse({ organizationId: id, userId: id, apiKey: 'k' }).success,
    ).toBe(true)
  })

  it('rejects an organization slug', () => {
    const result = accessFormSchema.safeParse({
      organizationId: 'modest-human-brands',
      userId: id,
      apiKey: 'k',
    })
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'Enter a valid organization ID: 32 characters, dashes optional',
    ])
  })
})