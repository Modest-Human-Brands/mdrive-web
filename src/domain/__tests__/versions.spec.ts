import { describe, expect, it } from 'vite-plus/test'
import type { VersionItem } from '@/api/versions'
import {
  comparePair,
  oldestFirst,
  validateNewVersion,
  versionTick,
  versionTitle,
} from '../versions'

const v = (version: number, current = false): VersionItem => ({
  version,
  uploadedAt: `2026-10-${17 + version}T12:00:00.000Z`,
  uploadedBy: 'Aarav Mehta',
  note: null,
  filename: `photo-${version}.jpg`,
  sizeBytes: 1000,
  current,
  url: `https://files.test/${version}`,
})

describe('version labels', () => {
  it('marks the current version', () => {
    expect(versionTitle(v(3, true))).toBe('Version 3 · Current')
    expect(versionTitle(v(2))).toBe('Version 2')
  })

  it('labels a timeline point with number and day', () => {
    expect(versionTick(v(2))).toMatch(/^v2 · Oct \d+$/)
  })

  it('falls back to the number when the date is unreadable', () => {
    expect(versionTick({ version: 4, uploadedAt: 'nope' })).toBe('v4')
  })
})

describe('oldestFirst', () => {
  it('sorts without changing the input', () => {
    const list = [v(3), v(1), v(2)]
    expect(oldestFirst(list).map((x) => x.version)).toEqual([1, 2, 3])
    expect(list.map((x) => x.version)).toEqual([3, 1, 2])
  })
})

describe('comparePair', () => {
  const list = [v(3, true), v(2), v(1)]

  it('sets an older pick against the current version', () => {
    const pair = comparePair(list, 1)
    expect([pair?.older.version, pair?.newer.version]).toEqual([1, 3])
  })

  it('sets the current pick against the version before it', () => {
    const pair = comparePair(list, 3)
    expect([pair?.older.version, pair?.newer.version]).toEqual([2, 3])
  })

  it('is null with a single version', () => {
    expect(comparePair([v(1, true)], 1)).toBeNull()
  })
})

describe('validateNewVersion', () => {
  const jpg = { name: 'a.jpg', type: 'image/jpeg', size: 10 }
  const mp4 = { name: 'a.mp4', type: 'video/mp4', size: 10 }

  it('accepts a file of the same kind', () => {
    expect(validateNewVersion(jpg, 'photo')).toBeNull()
    expect(validateNewVersion(mp4, 'video')).toBeNull()
  })

  it('refuses another kind', () => {
    expect(validateNewVersion(mp4, 'photo')).toBe('A new version of a photo must be a photo')
    expect(validateNewVersion(jpg, 'video')).toBe('A new version of a video must be a video')
  })

  it('refuses unsupported and empty files', () => {
    expect(validateNewVersion({ name: 'a.gif', type: 'image/gif', size: 5 }, 'photo')).toBe(
      'Unsupported file type',
    )
    expect(validateNewVersion({ ...jpg, size: 0 }, 'photo')).toBe('File is empty')
  })
})