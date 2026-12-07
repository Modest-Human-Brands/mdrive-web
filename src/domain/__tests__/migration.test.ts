import { describe, expect, it } from 'vite-plus/test'
import {
  canBeDestination,
  destinationNote,
  formatCount,
  percent,
  planError,
  providerName,
  toggleKind,
} from '../migration'
import { migrationApi } from '@/api/migration'

describe('migration domain', () => {
  it('validates a plan', () => {
    expect(planError({ source: null, destination: 'r2', kinds: ['photos'] })).toMatch(
      /Choose where/,
    )
    expect(planError({ source: 'r2', destination: 'r2', kinds: ['photos'] })).toMatch(/different/)
    expect(planError({ source: 's3', destination: 'r2', kinds: [] })).toMatch(/at least one/)
    expect(planError({ source: 's3', destination: 'r2', kinds: ['audio'] })).toBeNull()
  })

  it('toggles kinds', () => {
    expect(toggleKind(['photos'], 'videos')).toEqual(['photos', 'videos'])
    expect(toggleKind(['photos', 'videos'], 'photos')).toEqual(['videos'])
  })

  it('computes a clamped percentage', () => {
    expect(percent(0, 0)).toBe(0)
    expect(percent(30, 120)).toBe(25)
    expect(percent(200, 100)).toBe(100)
  })

  it('names providers', () => {
    expect(providerName('gdrive')).toBe('Google Drive')
    expect(providerName(null)).toBe('')
  })
})
describe('source and destination step', () => {
  it('offers "This computer" as a source only', () => {
    expect(canBeDestination('local')).toBe(false)
    expect(canBeDestination('s3')).toBe(true)
  })

  it('words the footer note', () => {
    expect(destinationNote('s3')).toBe('Amazon S3 selected as destination')
    expect(destinationNote(null)).toBe('Choose a destination')
  })

  it('groups thousands', () => {
    expect(formatCount(9840)).toBe('9,840')
  })

  it('previews a plan from the source (mock figures)', () => {
    expect(migrationApi.preview('r2')).toMatchObject({ files: 9840, sizeGb: 148 })
    expect(migrationApi.preview('local').sourceFiles).toBe('Stay on this computer')
  })
})