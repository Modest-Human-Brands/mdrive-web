import { describe, expect, it } from 'vite-plus/test'
import {
  MAX_FILE_BYTES,
  entryAction,
  entryChip,
  formatBytes,
  resolveMimeType,
  timeLeft,
  uploadProgress,
  validateFile,
} from '../upload'

describe('upload domain', () => {
  it('accepts supported types and rejects others', () => {
    expect(validateFile({ name: 'a.jpg', type: 'image/jpeg', size: 10 })).toBeNull()
    expect(validateFile({ name: 'a.mov', type: 'video/quicktime', size: 10 })).toBeNull()
    expect(validateFile({ name: 'a.gif', type: 'image/gif', size: 10 })).toBe(
      'Unsupported file type',
    )
  })

  it('falls back to the extension when the browser gives no type', () => {
    expect(resolveMimeType({ name: 'clip.MOV', type: '' })).toBe('video/quicktime')
    expect(validateFile({ name: 'clip.mp4', type: '', size: 10 })).toBeNull()
    expect(validateFile({ name: 'x.bin', type: '', size: 10 })).toBe('Unsupported file type')
  })

  it('enforces size limits', () => {
    expect(validateFile({ name: 'a.png', type: 'image/png', size: 0 })).toBe('File is empty')
    expect(validateFile({ name: 'a.png', type: 'image/png', size: MAX_FILE_BYTES + 1 })).toBe(
      'File is larger than 4 GB',
    )
  })

  it('formats bytes', () => {
    expect(formatBytes(500)).toBe('500 B')
    expect(formatBytes(1886553)).toBe('1.8 MB')
    expect(formatBytes(4 * 1024 ** 3)).toBe('4.0 GB')
  })

  it('totals upload progress, leaving failed bytes out', () => {
    const entry = (size: number, status: string, progress = 0) => ({
      file: { size },
      status,
      progress,
    })
    expect(
      uploadProgress([
        entry(100, 'done', 100),
        entry(100, 'uploading', 50),
        entry(500, 'failed', 10),
      ]),
    ).toEqual({
      files: 3,
      sentFiles: 1,
      failedFiles: 1,
      totalBytes: 200,
      sentBytes: 150,
      percent: 75,
    })
  })

  it('estimates the time left once there is enough to judge', () => {
    expect(timeLeft(100, 100, 1000)).toBe('')
    expect(timeLeft(0, 100, 5000)).toBe('')
    expect(timeLeft(100, 100, 5000)).toBe('less than 1 min left')
    expect(timeLeft(100, 2400, 5000)).toBe('2 min left')
  })
})
describe('entryChip and entryAction', () => {
  it('names each stage', () => {
    expect(entryChip({ status: 'ready', progress: 0 }).text).toBe('Starting')
    expect(entryChip({ status: 'uploading', progress: 62 }).text).toBe('Uploading 62%')
    expect(entryChip({ status: 'processing', progress: 100 }).text).toBe('Processing')
    expect(entryChip({ status: 'done', progress: 100 }).text).toBe('Uploaded')
    expect(entryChip({ status: 'failed', progress: 10 }).text).toBe('Upload failed')
  })

  it('offers Retry, Cancel or Remove, and nothing while processing', () => {
    expect(entryAction({ status: 'failed' })).toBe('Retry')
    expect(entryAction({ status: 'uploading' })).toBe('Cancel')
    expect(entryAction({ status: 'done' })).toBe('Remove')
    expect(entryAction({ status: 'processing' })).toBeNull()
  })
})