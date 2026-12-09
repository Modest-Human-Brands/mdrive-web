import { describe, expect, it } from 'vite-plus/test'
import { formatEta, renditionLabel } from '../rendition'

describe('rendition label', () => {
  it('words the time left', () => {
    expect(formatEta(undefined)).toBe('')
    expect(formatEta(20)).toBe('under a minute')
    expect(formatEta(95)).toBe('about 2 min')
    expect(formatEta(3600)).toBe('about 1 h')
    expect(formatEta(5400)).toBe('about 1 h 30 min')
  })

  it('shows percent and time left once known, a plain message before', () => {
    expect(renditionLabel(0, undefined)).toBe('Preparing optimised version')
    expect(renditionLabel(42, undefined)).toBe('Optimising 42%')
    expect(renditionLabel(42.4, 90)).toBe('Optimising 42% · about 2 min left')
  })
})