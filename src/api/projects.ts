import { config } from '@/config'
import { request } from './http'

/**
 * The API names a file's `url` and `videoUrl` by path (`/media/image/...`). The browser calls the API directly, so
 * the path needs the API's address in front; without it the page would ask its own origin and get its own index.html.
 */
function fromApi<T extends { url: string; videoUrl?: string }>(item: T): T {
  const absolute = (value: string) =>
    value.startsWith('/') ? `${config.apiBaseUrl}${value}` : value
  return {
    ...item,
    url: absolute(item.url),
    ...(item.videoUrl ? { videoUrl: absolute(item.videoUrl) } : {}),
  }
}

export interface ProjectSummary {
  id: string
  slug: string
  title: string
  /** ISO date string */
  date: string
  /** Notion status: Shoot, Edit, Delivered, ... */
  status: string
  client?: { name: string; avatar?: string }
  mediaCount: { photo: number; video: number }
  /** Files in the project still waiting for the client's decision */
  awaitingReview: number
  /** Media slugs usable with `previewUrl` */
  previewImages: string[]
}

export type ProjectStage = 'Plan' | 'Shoot' | 'Edit' | 'Delivered'

export interface ProjectList {
  data: ProjectSummary[]
  totalItems: number
  /** Counts over every matching project, not only this page */
  totals: { projects: number; awaitingReview: number }
}

export interface ProjectListParams {
  status?: string
  search?: string
  page?: number
  limit?: number
}

export const projectsApi = {
  list: (params: ProjectListParams = {}, signal?: AbortSignal) =>
    request<ProjectList>('/projects', { query: { ...params }, signal }),

  /** Team: creates a project at stage Plan. `date` is YYYY-MM-DD and defaults to today on the server. */
  create: (body: { name: string; date?: string }) =>
    request<ProjectSummary>('/projects', { method: 'POST', body }),

  /** Team: moves a project to another stage. */
  setStatus: (projectId: string, status: ProjectStage) =>
    request<{ id: string; status: ProjectStage }>(`/projects/${encodeURIComponent(projectId)}`, {
      method: 'PATCH',
      body: { status },
    }),

  get: (projectId: string, signal?: AbortSignal) =>
    request<ProjectDetail>(`/projects/${encodeURIComponent(projectId)}`, { signal }),

  media: (projectId: string, params: MediaListParams = {}, signal?: AbortSignal) =>
    request<MediaList>(`/projects/${encodeURIComponent(projectId)}/media`, {
      query: { ...params },
      signal,
    }).then((list) => ({ ...list, data: list.data.map(fromApi) })),

  /** One media item with its EXIF block. */
  mediaDetail: (mediaId: string, signal?: AbortSignal) =>
    request<MediaDetail>(`/media/${encodeURIComponent(mediaId)}`, { signal }).then(fromApi),

  /** Files in the release request and where each stands. */
  releaseOverview: (projectId: string, signal?: AbortSignal) =>
    request<ReleaseOverview>(`/projects/${encodeURIComponent(projectId)}/release-request`, {
      signal,
    }),

  /** Client: asks for approved files to be released (they become awaiting). */
  requestRelease: (projectId: string, mediaIds: string[]) =>
    request<ReleaseOverview>(`/projects/${encodeURIComponent(projectId)}/release-request`, {
      method: 'POST',
      body: { mediaIds },
    }),

  /** Team: releases every awaiting file except the held-back ones. */
  release: (projectId: string, holdBack: string[]) =>
    request<ReleaseOverview>(`/projects/${encodeURIComponent(projectId)}/release`, {
      method: 'POST',
      body: { holdBack },
    }),

  /** Team: released and held files go back to approved. */
  undoRelease: (projectId: string) =>
    request<ReleaseOverview & { reverted: number }>(
      `/projects/${encodeURIComponent(projectId)}/release`,
      { method: 'DELETE' },
    ),

  /** Records the client's review. 409 while any file is still pending. */
  submitReview: (projectId: string, note: string, signal?: AbortSignal) =>
    request<{
      projectId: string
      summary: { pending: number; rejected: number }
      submittedAt: string
    }>(`/projects/${encodeURIComponent(projectId)}/review`, {
      method: 'POST',
      body: { note },
      signal,
    }),
}

export interface ReleaseOverview {
  projectId: string
  summary: { awaiting: number; held: number; released: number }
  items: {
    mediaId: string
    filename: string
    state: 'approved' | 'awaiting' | 'held' | 'release'
  }[]
  /** Who asked for the release and when; null when nothing is waiting or it is unknown */
  request?: { by: string; at: string } | null
}

export type MediaType = 'photo' | 'video' | 'audio'
export type MediaStatus =
  | 'plan'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'awaiting'
  | 'held'
  | 'release'
  | 'archive'

export interface ApprovalCounts {
  total: number
  plan: number
  pending: number
  approved: number
  rejected: number
  awaiting: number
  held: number
  release: number
  archive: number
}

export interface MediaBreakdown {
  count: number
  storageBytes: number
  humanReadableStorage: string
  approval: ApprovalCounts
}

export interface ProjectDetail {
  id: string
  name: string
  status: string
  createdAt: string
  updatedAt: string
  mediaSummary: {
    totals: { count: number; storageBytes: number; humanReadableStorage: string }
    breakdown: Record<MediaType, MediaBreakdown>
  }
}

export interface MediaItem {
  id: string
  url: string
  /** Playable file, videos only */
  videoUrl?: string
  filename: string
  status: MediaStatus
  type: MediaType
  metadata: { resolution?: string; aspectRatio?: string }
  /** ISO time the file was added */
  createdAt?: string
  version?: number
  sizeBytes?: number | null
  /** Video length in seconds */
  durationSec?: number | null
  uploadedBy?: string | null
}

export interface MediaExif {
  camera?: string
  lens?: string
  shutter?: string
  iso?: number
  colorProfile?: string
  location?: string
  /** Coordinates from the file, when it has them */
  gps?: { lat: number; lng: number }
  /** Video codec as the processor names it (h264, hevc, …) */
  codec?: string
  bitDepth?: string
  frameRate?: number
}

export interface MediaDetail extends MediaItem {
  exif: MediaExif | null
}

export interface MediaList {
  data: MediaItem[]
  totalItems: number
}

export interface MediaListParams {
  /** One status, or several separated by commas ("awaiting,held") */
  status?: string
  sort?: 'date_desc' | 'date_asc'
  page?: number
  limit?: number
}