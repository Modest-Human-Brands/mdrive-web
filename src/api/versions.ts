import { request } from './http'

export interface VersionItem {
  version: number
  /** ISO time the version was uploaded */
  uploadedAt: string
  uploadedBy: string | null
  /** Change note given with the upload */
  note: string | null
  filename: string
  sizeBytes: number | null
  /** The version the media shows now */
  current: boolean
  /** Presigned link to the file, valid for `expiresIn` seconds */
  url: string
}

export interface VersionList {
  mediaId: string
  expiresIn: number
  /** Newest first */
  versions: VersionItem[]
}

export interface VersionUpload {
  batchId: string
  version: number
  uploads: { filename: string; uploadId: string; uploadUrl: string }[]
}

export const versionsApi = {
  list: (mediaId: string, signal?: AbortSignal) =>
    request<VersionList>(`/media/${encodeURIComponent(mediaId)}/versions`, { signal }),

  /** Reserves the next version number and returns a presigned upload URL. */
  start: (
    mediaId: string,
    file: { filename: string; mimeType: string; sizeBytes: number },
    note: string,
  ) =>
    request<VersionUpload>(`/media/${encodeURIComponent(mediaId)}/versions/upload`, {
      method: 'POST',
      body: { file, ...(note ? { note } : {}) },
    }),
}