import { request } from './http'

export type ReviewDecision = 'approved' | 'rejected' | 'pending'

export interface DownloadAsset {
  mediaId: string
  filename: string
  downloadUrl: string
}

export interface ZipJob {
  jobId: string
  state: 'preparing' | 'ready' | 'failed'
  fileCount: number
  /** Size of the finished zip */
  bytes?: number
  /** Presigned link, only when ready */
  url?: string
  /** Seconds the link stays valid */
  expiresIn?: number
  error?: string
}

export const mediaApi = {
  /** Sets the review status of the given media. */
  setStatus: (mediaIds: string[], status: ReviewDecision, signal?: AbortSignal) =>
    request<{ success: boolean; updatedCount: number }>('/media/action', {
      method: 'POST',
      body: { action: 'approve', mediaIds, params: { status } },
      signal,
    }),

  /** Presigned download URLs (valid for `expiresIn` seconds). */
  downloads: (projectId: string, mediaIds: string[], signal?: AbortSignal) =>
    request<{ assets: DownloadAsset[]; expiresIn: number }>('/media/downloads', {
      method: 'POST',
      body: { projectId, mediaIds },
      signal,
    }),

  /** Starts building a zip of released files (at most 100). */
  startZip: (projectId: string, mediaIds: string[]) =>
    request<ZipJob>('/media/downloads/zip', { method: 'POST', body: { projectId, mediaIds } }),

  /** State of a zip; 410 when it has expired. */
  zipStatus: (jobId: string, signal?: AbortSignal) =>
    request<ZipJob>(`/media/downloads/zip/${encodeURIComponent(jobId)}`, { signal }),
}