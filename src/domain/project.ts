import { z } from 'zod'
import { config } from '@/config'
import type { ProjectSummary } from '@/api/projects'

export const STATUS_FILTERS = ['All', 'Shoot', 'Edit', 'Delivered'] as const
export type StatusFilter = (typeof STATUS_FILTERS)[number]

export type StatusTone = 'info' | 'success' | 'neutral'

export function statusTone(status: string): StatusTone {
  const s = status.toLowerCase()
  if (s === 'delivered') return 'success'
  if (s === 'edit') return 'info'
  return 'neutral'
}

/** "82 photos · 20 videos"; zero counts are omitted, singular handled. */
export function formatMediaCount(count: ProjectSummary['mediaCount']): string {
  const parts: string[] = []
  if (count.photo > 0) parts.push(`${count.photo} ${count.photo === 1 ? 'photo' : 'photos'}`)
  if (count.video > 0) parts.push(`${count.video} ${count.video === 1 ? 'video' : 'videos'}`)
  return parts.length ? parts.join(' · ') : 'No media yet'
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date)
}

/** "12 projects · 3 awaiting your review" */
export function formatProjectsLine(totals: { projects: number; awaitingReview: number }): string {
  const parts = [`${totals.projects} ${totals.projects === 1 ? 'project' : 'projects'}`]
  if (totals.awaitingReview) parts.push(`${totals.awaitingReview} awaiting your review`)
  return parts.join(' · ')
}

/** "Acme Studios · 10 May 2026" */
export function formatProjectMeta(project: ProjectSummary): string {
  return [project.client?.name, formatDate(project.date)].filter(Boolean).join(' · ')
}

/**
 * Transformed image served by the MDrive API (IPX args). For media that is not released yet the API sends the slug with
 * its signed query ("slug?exp=..&sig=.."), which `/media` requires; it is kept as the query of the URL.
 */
export function previewUrl(entry: string, args = 'w_480&f_auto&q_75'): string {
  const [slug = '', query] = entry.split('?')
  return `${config.apiBaseUrl}/media/image/${args}/${encodeURIComponent(slug)}${query ? `?${query}` : ''}`
}
export const PROJECT_STAGES = ['Plan', 'Shoot', 'Edit', 'Delivered'] as const

/** The stage as the API names it ("shoot" from the project page becomes "Shoot"); Plan when unknown. */
export function toStage(status: string): (typeof PROJECT_STAGES)[number] {
  return PROJECT_STAGES.find((s) => s.toLowerCase() === status.toLowerCase()) ?? 'Plan'
}

/** Today as YYYY-MM-DD in the viewer's time zone, the default project date. */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Message for an invalid new project, or null. */
export function validateNewProject(name: string, date: string): string | null {
  if (!name.trim()) return 'Give the project a name.'
  if (name.trim().length > 120) return 'The name can have at most 120 characters.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Pick a date.'
  return null
}

/** The new project form, checked by {@link validateNewProject}; the name comes out trimmed. */
export const newProjectSchema = z
  .object({ name: z.string(), date: z.string() })
  .superRefine(({ name, date }, ctx) => {
    const message = validateNewProject(name, date)
    if (message) ctx.addIssue({ code: 'custom', message })
  })
  .transform(({ name, date }) => ({ name: name.trim(), date }))