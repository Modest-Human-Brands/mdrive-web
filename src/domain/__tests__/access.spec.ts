import { describe, expect, it } from 'vite-plus/test'
import { isNotionPageId } from '../access'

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