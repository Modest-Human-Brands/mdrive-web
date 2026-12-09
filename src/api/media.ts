import { request } from './http'

export type ReviewDecision = 'approved' | 'rejected' | 'pending'

export interface DownloadAsset {
  mediaId: string
  filename: string
  downloadUrl: string
}

/** Whether the optimised version of a video is ready; `none` until someone plays it. */
export type RenditionState = 'none' | 'processing' | 'ready' | 'failed'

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
  /** When mmedia drops the zip (ISO time) */
  availableUntil?: string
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

  /** Team: removes files (the server archives them in Notion). */
  remove: (mediaIds: string[]) =>
    request<{ success: boolean; updatedCount: number }>('/media/action', {
      method: 'POST',
      body: { action: 'delete', mediaIds },
    }),

  /** Team: moves files, with their versions and comments, to another project. */
  move: (mediaIds: string[], targetProjectId: string) =>
    request<{ success: boolean; updatedCount: number }>('/media/action', {
      method: 'POST',
      body: { action: 'move', mediaIds, params: { targetProjectId } },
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

  /** State of the optimised version of a video. */
  rendition: (mediaId: string, signal?: AbortSignal) =>
    request<{
      state: RenditionState
      manifestUrl?: string
      progress?: number
      etaSec?: number
      error?: string
    }>(`/media/${encodeURIComponent(mediaId)}/rendition`, { signal }),

  /** Forgets a failed optimisation so the next play starts it again. */
  resetRendition: (mediaId: string) =>
    request<void>(`/media/${encodeURIComponent(mediaId)}/rendition`, { method: 'DELETE' }),

  /** State of a zip; 410 when it has expired. */
  zipStatus: (jobId: string, signal?: AbortSignal) =>
    request<ZipJob>(`/media/downloads/zip/${encodeURIComponent(jobId)}`, { signal }),
}