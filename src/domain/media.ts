import type {
  ApprovalCounts,
  MediaDetail,
  MediaItem,
  MediaStatus,
  MediaType,
  ProjectDetail,
} from '@/api/projects'
import { formatBytes } from '@/domain/upload'

/** Review tabs from the design, mapped to API statuses. */
export const REVIEW_TABS = [
  { label: 'Review', status: 'pending' },
  { label: 'Approved', status: 'approved' },
  { label: 'Not Approved', status: 'rejected' },
  { label: 'Awaiting', status: 'awaiting' },
  { label: 'Release', status: 'release' },
] as const satisfies readonly { label: string; status: MediaStatus }[]

export type ReviewStatus = (typeof REVIEW_TABS)[number]['status']

/** The Awaiting tab also holds the files the team held back. */
export function tabStatuses(status: ReviewStatus): string {
  return status === 'awaiting' ? 'awaiting,held' : status
}

const STATUS_LABEL: Record<MediaStatus, string> = {
  plan: 'Plan',
  pending: 'Review',
  approved: 'Approved',
  rejected: 'Not approved',
  awaiting: 'Awaiting',
  held: 'Held back',
  release: 'Released',
  archive: 'Archive',
}

export function mediaStatusLabel(status: MediaStatus): string {
  return STATUS_LABEL[status] ?? status
}

export type MediaTone = 'warning' | 'success' | 'danger' | 'neutral'

export function mediaStatusTone(status: MediaStatus): MediaTone {
  switch (status) {
    case 'pending':
    case 'awaiting':
      return 'warning'
    case 'approved':
    case 'release':
      return 'success'
    case 'rejected':
    case 'held':
      return 'danger'
    default:
      return 'neutral'
  }
}

function sumApproval(summary: ProjectDetail['mediaSummary'], key: keyof ApprovalCounts): number {
  return Object.values(summary.breakdown).reduce((n, b) => n + b.approval[key], 0)
}

/** Count per review tab, summed over photo/video/audio. */
export function reviewCounts(summary: ProjectDetail['mediaSummary']): Record<ReviewStatus, number> {
  return {
    pending: sumApproval(summary, 'pending'),
    approved: sumApproval(summary, 'approved'),
    rejected: sumApproval(summary, 'rejected'),
    awaiting: sumApproval(summary, 'awaiting') + sumApproval(summary, 'held'),
    release: sumApproval(summary, 'release'),
  }
}

/** "82 photos · 20 videos · 3 awaiting your review" */
export function formatProjectLine(summary: ProjectDetail['mediaSummary']): string {
  const { photo, video } = summary.breakdown
  const parts: string[] = []
  if (photo.count) parts.push(`${photo.count} ${photo.count === 1 ? 'photo' : 'photos'}`)
  if (video.count) parts.push(`${video.count} ${video.count === 1 ? 'video' : 'videos'}`)
  const awaiting = sumApproval(summary, 'pending')
  if (awaiting) parts.push(`${awaiting} awaiting your review`)
  return parts.join(' · ') || 'No media yet'
}

/**
 * Status after the reviewer presses approve or reject. Pressing the same
 * decision again undoes it (back to pending).
 */
export function nextStatus(
  current: MediaStatus,
  decision: 'approved' | 'rejected',
): 'approved' | 'rejected' | 'pending' {
  return current === decision ? 'pending' : decision
}

/** Only released media can be downloaded. */
export function canDownload(status: MediaStatus): boolean {
  return status === 'release'
}

/** Only these statuses are part of the client's review. */
export function canReview(status: MediaStatus): boolean {
  return status === 'pending' || status === 'approved' || status === 'rejected'
}

export interface ReviewTotals {
  approved: number
  rejected: number
  pending: number
}

export function reviewTotals(summary: ProjectDetail['mediaSummary']): ReviewTotals {
  const counts = reviewCounts(summary)
  return { approved: counts.approved, rejected: counts.rejected, pending: counts.pending }
}

/** Narrows already loaded media by filename or uploader, and by type. */
export function filterMedia(
  items: readonly MediaItem[],
  query: string,
  type?: MediaType,
): MediaItem[] {
  const q = query.trim().toLowerCase()
  return items.filter(
    (item) =>
      (!type || item.type === type) &&
      (!q || [item.filename, item.uploadedBy].some((v) => v?.toLowerCase().includes(q))),
  )
}

/** Adds the id when absent, removes it when present. */
export function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]
}

/** What deleting says about its effect; the file goes for everyone, the client included. */
export function deleteWarning(count: number): string {
  return count === 1
    ? 'The file, its versions and comments are removed for everyone, including the client. This can’t be undone from here.'
    : `These ${count} files, with their versions and comments, are removed for everyone, including the client. This can’t be undone from here.`
}

/** Download works only when every selected file is released. */
export function allReleased(items: readonly MediaItem[], ids: readonly string[]): boolean {
  return ids.every((id) => items.some((i) => i.id === id && canDownload(i.status)))
}

/** "3 files · go to release" style label. */
export function fileCount(n: number): string {
  return `${n} ${n === 1 ? 'file' : 'files'}`
}

/** A zip holds at most this many files (code-drive refuses more). */
export const ZIP_MAX_FILES = 100

/** One file is downloaded as it is; several are zipped. */
export function downloadMode(count: number): 'single' | 'zip' {
  return count > 1 ? 'zip' : 'single'
}

/** "The link is valid for 1 hour." from the link lifetime in seconds. */
export function linkValidity(seconds?: number): string {
  if (!seconds) return ''
  const hours = Math.round(seconds / 3600)
  const [n, unit] = hours >= 1 ? [hours, 'hour'] : [Math.max(1, Math.round(seconds / 60)), 'minute']
  return `The link is valid for ${n} ${unit}${n === 1 ? '' : 's'}.`
}

/** Seconds as "01:09" or "1:02:03"; empty when unknown. */
export function formatDuration(totalSeconds?: number | null): string {
  if (!totalSeconds || totalSeconds <= 0 || !Number.isFinite(totalSeconds)) return ''
  const s = Math.round(totalSeconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  const min = String(m).padStart(2, '0')
  return h > 0 ? `${h}:${min}:${sec}` : `${min}:${sec}`
}

export interface DetailRow {
  label: string
  value: string
  /** Opens in a new tab when set */
  href?: string
}

/**
 * Rows for the viewer panel. Only values the API actually has are listed,
 * so missing EXIF (null until the media processor sends it) simply shows nothing.
 */
export function detailRows(
  item: MediaDetail | MediaItem,
  relativeTime: (iso: string) => string,
): DetailRow[] {
  const exif = 'exif' in item ? item.exif : null
  const ext = item.filename.split('.').pop()?.toUpperCase()
  const rows: (DetailRow | null)[] = [
    { label: 'Type', value: item.type.charAt(0).toUpperCase() + item.type.slice(1) },
    ext ? { label: 'Format', value: ext } : null,
    item.metadata.resolution ? { label: 'Resolution', value: item.metadata.resolution } : null,
    item.metadata.aspectRatio ? { label: 'Aspect ratio', value: item.metadata.aspectRatio } : null,
    item.sizeBytes ? { label: 'Size', value: formatBytes(item.sizeBytes) } : null,
    item.durationSec ? { label: 'Duration', value: formatDuration(item.durationSec) } : null,
    item.createdAt ? { label: 'Created At', value: relativeTime(item.createdAt) } : null,
    item.uploadedBy ? { label: 'Person', value: item.uploadedBy } : null,
    item.version && item.version > 1 ? { label: 'Version', value: `v${item.version}` } : null,
    exif?.location ? { label: 'Location', value: exif.location } : null,
    exif?.camera ? { label: 'Camera', value: exif.camera } : null,
    exif?.lens ? { label: 'Lens', value: exif.lens } : null,
    exif?.shutter ? { label: 'Shutter', value: exif.shutter } : null,
    exif?.iso ? { label: 'ISO', value: String(exif.iso) } : null,
    exif?.colorProfile ? { label: 'Color Profile', value: exif.colorProfile } : null,
  ]
  return rows.filter((row): row is DetailRow => row !== null)
}

/** "3:4" -> "3 / 4"; falls back to portrait 3 / 4. */
export function cssAspectRatio(ratio?: string): string {
  const match = /^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)$/.exec(ratio ?? '')
  return match ? `${match[1]} / ${match[2]}` : '3 / 4'
}
/** Under this many seconds left, the zip card warns that the zip is about to go. */
export const ZIP_EXPIRING_SEC = 10 * 60

/** "23 h 59 min", "4 min", "less than a minute". */
export function formatTimeLeft(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  if (total < 60) return 'less than a minute'
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`
}
const CODEC_NAMES: Record<string, string> = {
  h264: 'H.264 (AVC)',
  avc: 'H.264 (AVC)',
  hevc: 'H.265 (HEVC)',
  h265: 'H.265 (HEVC)',
  vp9: 'VP9',
  av1: 'AV1',
  prores: 'Apple ProRes',
}

/** "h264" -> "H.264 (AVC)"; unknown codecs show as the processor names them, upper case. */
export function formatCodec(name: string): string {
  return CODEC_NAMES[name.toLowerCase()] ?? name.toUpperCase()
}

/** "29.97 fps", "24 fps". */
export function formatFrameRate(fps: number): string {
  return `${Math.round(fps * 100) / 100} fps`
}

/**
 * Technical facts behind the viewer's "More" row: codec, bit depth, frame rate and GPS.
 * Only values the file has are listed, so the row can be left out when this is empty.
 */
export function moreRows(item: MediaDetail | MediaItem): DetailRow[] {
  const exif = 'exif' in item ? item.exif : null
  const gps = exif?.gps
  const rows: (DetailRow | null)[] = [
    exif?.codec ? { label: 'Codec', value: formatCodec(exif.codec) } : null,
    exif?.bitDepth ? { label: 'Bit depth', value: exif.bitDepth } : null,
    exif?.frameRate ? { label: 'Frame rate', value: formatFrameRate(exif.frameRate) } : null,
    gps && Number.isFinite(gps.lat) && Number.isFinite(gps.lng)
      ? {
          label: 'GPS',
          value: `${gps.lat.toFixed(5)}, ${gps.lng.toFixed(5)}`,
          href: `https://www.google.com/maps?q=${gps.lat},${gps.lng}`,
        }
      : null,
  ]
  return rows.filter((row): row is DetailRow => row !== null)
}
export interface VideoQuality {
  /** "1080p", "720p", "480p" */
  label: string
  hint: string
  url: string
}

const QUALITIES = [
  { label: '1080p', hint: 'Sharpest', width: 1920, height: 1080 },
  { label: '720p', hint: '', width: 1280, height: 720 },
  { label: '480p', hint: 'Saves data', width: 854, height: 480 },
]
/** The size the API serves a video at when none is asked for. */
export const DEFAULT_QUALITY = '720p'

/** Short side in pixels of a "1596 × 898" or "720p" resolution, or null when it can't be read. */
function sourceHeight(resolution?: string): number | null {
  const tier = resolution?.match(/^\s*(\d+)p\s*$/i)
  if (tier) return Number(tier[1])
  const found = resolution?.match(/(\d+)\s*\D\s*(\d+)/)
  // The short side decides the tier, so a portrait clip is rated like its landscape twin.
  return found ? Math.min(Number(found[1]), Number(found[2])) : null
}

/**
 * The qualities a video can be played at, sharpest first. The size sits in the URL as `s_WxH`;
 * only sizes the source reaches are offered (all of them when its size is unknown).
 */
export function videoQualities(videoUrl: string, resolution?: string): VideoQuality[] {
  if (!/\/s_\d+x\d+\//.test(videoUrl)) return []
  const height = sourceHeight(resolution)
  const offered = QUALITIES.filter((q) => height == null || q.height <= height)
  const list = offered.length ? offered : QUALITIES.slice(-1)
  return list.map((q) => ({
    label: q.label,
    hint: q.hint,
    url: videoUrl.replace(/\/s_\d+x\d+\//, `/s_${q.width}x${q.height}/`),
  }))
}
export type ExportKey = 'original' | 'web' | 'webp' | 'avif'

export interface ExportOption {
  key: ExportKey
  label: string
  hint: string
}

const EXPORTS: { key: ExportKey; label: string; hint: string; args?: string; ext?: string }[] = [
  { key: 'original', label: 'Original', hint: '' },
  { key: 'web', label: 'Web size', hint: 'JPG · 2048 px', args: 'f_jpeg,w_2048', ext: 'jpg' },
  { key: 'webp', label: 'WebP', hint: 'Smaller file', args: 'f_webp', ext: 'webp' },
  { key: 'avif', label: 'AVIF', hint: 'Smallest file', args: 'f_avif', ext: 'avif' },
]

/** The ways a photo can be exported; only photos have more than the original. */
export function exportOptions(item: Pick<MediaItem, 'type' | 'filename' | 'sizeBytes'>) {
  if (item.type !== 'photo') return []
  const ext = item.filename.split('.').pop()?.toUpperCase()
  const original = [ext, item.sizeBytes ? formatBytes(item.sizeBytes) : null]
    .filter(Boolean)
    .join(' · ')
  return EXPORTS.map((o): ExportOption => ({
    key: o.key,
    label: o.label,
    hint: o.key === 'original' ? original : o.hint,
  }))
}

/** The image-route URL of an export: the size args of the picture's URL are swapped for the export's. */
export function exportUrl(imageUrl: string, key: Exclude<ExportKey, 'original'>): string | null {
  const args = EXPORTS.find((o) => o.key === key)?.args
  return args && /\/media\/image\/[^/]+\//.test(imageUrl)
    ? imageUrl.replace(/\/media\/image\/[^/]+\//, `/media/image/${args}/`)
    : null
}

/** The file name of an export: the original name with the new extension. */
export function exportFilename(filename: string, key: Exclude<ExportKey, 'original'>): string {
  const ext = EXPORTS.find((o) => o.key === key)?.ext ?? ''
  const dot = filename.lastIndexOf('.')
  return `${dot > 0 ? filename.slice(0, dot) : filename}.${ext}`
}