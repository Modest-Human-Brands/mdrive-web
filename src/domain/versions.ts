import type { VersionItem } from '@/api/versions'
import { resolveMimeType, validateFile } from '@/domain/upload'

const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

/** "Version 3 · Current" or "Version 2". */
export function versionTitle(v: Pick<VersionItem, 'version' | 'current'>): string {
  return v.current ? `Version ${v.version} · Current` : `Version ${v.version}`
}

/** "Oct 21, 4:35 PM" */
export function versionTime(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : dateTime.format(d)
}

/** "v2 · Oct 20", the label under a point of the timeline. */
export function versionTick(v: Pick<VersionItem, 'version' | 'uploadedAt'>): string {
  const d = new Date(v.uploadedAt)
  return Number.isNaN(d.getTime()) ? `v${v.version}` : `v${v.version} · ${day.format(d)}`
}

/** Oldest first, the order the timeline reads in. */
export function oldestFirst<T extends { version: number }>(versions: readonly T[]): T[] {
  return [...versions].sort((a, b) => a.version - b.version)
}

/**
 * The two versions to show side by side: the one picked and the current one.
 * When the current one is picked, it is set against the version before it.
 * Null while there is only one version.
 */
export function comparePair(
  versions: readonly VersionItem[],
  picked: number,
): { older: VersionItem; newer: VersionItem } | null {
  const sorted = oldestFirst(versions)
  if (sorted.length < 2) return null
  const current = sorted.find((v) => v.current) ?? sorted.at(-1)!
  const pick = sorted.find((v) => v.version === picked) ?? current
  if (pick.version !== current.version) {
    return pick.version < current.version
      ? { older: pick, newer: current }
      : { older: current, newer: pick }
  }
  const before = sorted.filter((v) => v.version < current.version).at(-1)
  return before ? { older: before, newer: current } : null
}

/** A new version must be a valid file of the same kind as the media (photo or video). */
export function validateNewVersion(
  file: Pick<File, 'name' | 'type' | 'size'>,
  kind: 'photo' | 'video' | 'audio',
): string | null {
  const problem = validateFile(file)
  if (problem) return problem
  const fileKind = resolveMimeType(file).startsWith('video/') ? 'video' : 'photo'
  if (fileKind !== kind) return `A new version of a ${kind} must be a ${kind}`
  return null
}