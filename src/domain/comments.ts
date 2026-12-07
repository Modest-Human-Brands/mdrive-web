import type { Comment, CommentReply } from '@/api/comments'

/** "just now", "5m ago", "2h ago", "3d ago", else a short date. */
export function timeAgo(iso: string, now: number = Date.now()): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const seconds = Math.max(0, Math.round((now - then) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(then).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?'
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** Pointer position inside a rect as clamped percentages with one decimal. */
export function toPercent(
  point: { x: number; y: number },
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  const clamp = (v: number) => Math.min(100, Math.max(0, v))
  return {
    x: round1(clamp(((point.x - rect.left) / rect.width) * 100)),
    y: round1(clamp(((point.y - rect.top) / rect.height) * 100)),
  }
}

export const ZOOM_MIN = 1
export const ZOOM_MAX = 3
export const ZOOM_STEP = 0.5

export function nextZoom(current: number, direction: 1 | -1): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, current + direction * ZOOM_STEP))
}

export interface TimelineEntry {
  comment: Comment | CommentReply
  /** Root comment a reply to this entry belongs to */
  thread: Comment
}

/** Comments and replies as one list, oldest first. */
export function timelineEntries(threads: Comment[]): TimelineEntry[] {
  return threads
    .flatMap((thread) => [thread, ...thread.replies].map((comment) => ({ comment, thread })))
    .sort((a, b) => a.comment.createdAt.localeCompare(b.comment.createdAt))
}

/**
 * Places a floating card beside a pin, inside the media: below it in the upper half, above it in
 * the lower half, and sliding from left-aligned to right-aligned across the width. The scale
 * keeps the card its own size while the media is zoomed.
 */
export function anchorStyle(point: { x: number; y: number }, zoom = 1) {
  const below = point.y <= 50
  return {
    left: `${point.x}%`,
    ...(below
      ? { top: `calc(${point.y}% + 1.25rem)` }
      : { bottom: `calc(${100 - point.y}% + 1.25rem)` }),
    transform: `translateX(-${point.x}%) scale(${1 / zoom})`,
    transformOrigin: `${point.x}% ${below ? '0' : '100%'}`,
  }
}
/** "00:19", or "1:02:03" past an hour. */
export function formatTimecode(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`
}

/** Seconds a pin stays on screen around its timecode while a video plays. */
export const PIN_WINDOW_SEC = 2

/** Pins to show at the playback time: comments without a timecode always, timed ones near it. */
export function pinsAt<T extends { timecodeSec?: number | null }>(pins: T[], time: number): T[] {
  return pins.filter(
    (p) => p.timecodeSec == null || Math.abs(p.timecodeSec - time) <= PIN_WINDOW_SEC,
  )
}

/** Position of a timecode on the scrub bar, 0 to 100. */
export function scrubPercent(time: number, duration: number): number {
  if (!(duration > 0)) return 0
  return Math.min(100, Math.max(0, (time / duration) * 100))
}