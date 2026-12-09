export const MAX_FILE_BYTES = 4 * 1024 ** 3
export const ACCEPT = 'image/jpeg,image/png,video/mp4,video/quicktime'
export const ACCEPTED_LABEL = 'JPG, PNG, MP4, MOV · 4 GB max each'

const ALLOWED = new Set(['image/jpeg', 'image/png', 'video/mp4', 'video/quicktime'])
const EXT_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
}

/** Browser-reported type, falling back to the extension (some OSes leave it empty). */
export function resolveMimeType(file: Pick<File, 'name' | 'type'>): string {
  if (file.type) return file.type
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return EXT_MIME[ext] ?? ''
}

/** Returns an error message, or null when the file can be uploaded. */
export function validateFile(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
  if (!ALLOWED.has(resolveMimeType(file))) return 'Unsupported file type'
  if (file.size === 0) return 'File is empty'
  if (file.size > MAX_FILE_BYTES) return 'File is larger than 4 GB'
  return null
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i++
  }
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)} ${units[i]}`
}
export interface UploadProgress {
  files: number
  /** Files whose bytes have all arrived */
  sentFiles: number
  failedFiles: number
  totalBytes: number
  sentBytes: number
  percent: number
}

/** Totals for the progress card; failed files are left out of the bytes. */
export function uploadProgress(
  entries: readonly { file: { size: number }; status: string; progress: number }[],
): UploadProgress {
  let sentFiles = 0
  let failedFiles = 0
  let totalBytes = 0
  let sentBytes = 0
  for (const { file, status, progress } of entries) {
    if (status === 'failed') {
      failedFiles++
      continue
    }
    const sent = status === 'done' || status === 'processing'
    if (sent) sentFiles++
    totalBytes += file.size
    sentBytes += sent ? file.size : (file.size * progress) / 100
  }
  const percent = totalBytes ? Math.floor((sentBytes / totalBytes) * 100) : 0
  return { files: entries.length, sentFiles, failedFiles, totalBytes, sentBytes, percent }
}

/** "3 min left", from bytes sent during `elapsedMs`; empty until there is enough to judge. */
export function timeLeft(sentNow: number, remaining: number, elapsedMs: number): string {
  if (elapsedMs < 3000 || sentNow <= 0 || remaining <= 0) return ''
  const seconds = (remaining / sentNow) * (elapsedMs / 1000)
  if (seconds < 60) return 'less than 1 min left'
  if (seconds < 3600) return `${Math.round(seconds / 60)} min left`
  return `${Math.round(seconds / 3600)} h left`
}

/** Label and colour class of an entry's stage chip. */
export function entryChip(entry: { status: string; progress: number }): {
  text: string
  cls: string
} {
  switch (entry.status) {
    case 'ready':
      return { text: 'Ready', cls: 'bg-border-strong' }
    case 'uploading':
      return { text: `Uploading ${entry.progress}%`, cls: 'bg-info' }
    case 'processing':
      return { text: 'Processing', cls: 'bg-info' }
    case 'done':
      return { text: 'Uploaded', cls: 'bg-success' }
    default:
      return { text: 'Upload failed', cls: 'bg-danger-strong' }
  }
}

/** The button a row offers for its stage; none while the server processes it. */
export function entryAction(entry: { status: string }): 'Retry' | 'Remove' | 'Cancel' | null {
  if (entry.status === 'failed') return 'Retry'
  if (entry.status === 'processing') return null
  return entry.status === 'uploading' ? 'Cancel' : 'Remove'
}