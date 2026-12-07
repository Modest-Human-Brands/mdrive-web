import type { ReleaseOverview } from '@/api/projects'
import { timeAgo } from '@/domain/comments'
import { fileCount } from '@/domain/media'

export interface ReleaseBanner {
  kind: 'requested' | 'released' | 'held'
  chip: string
  tone: 'warning' | 'success' | 'danger'
  text: string
  action?: 'review' | 'undo'
}

/** "3 approved files are" / "1 approved file is" */
const approved = (n: number) => `${n} approved ${n === 1 ? 'file is' : 'files are'}`
const were = (n: number) => (n === 1 ? 'was' : 'were')

/**
 * Banners above the grid for the current release state. A project can show two at once
 * (a new request while earlier files are released). Wording follows the design.
 */
export function releaseBanners(
  summary: ReleaseOverview['summary'],
  team: boolean,
  request?: ReleaseOverview['request'],
  now: number = Date.now(),
): ReleaseBanner[] {
  const { awaiting, held, released } = summary
  const banners: ReleaseBanner[] = []
  const ago = request ? timeAgo(request.at, now) : ''
  const when = ago ? ` ${ago}` : ''

  if (awaiting > 0) {
    banners.push({
      kind: 'requested',
      chip: 'Release requested',
      tone: 'warning',
      text: team
        ? `${request?.by ?? 'The client'} submitted a review${when}. ${approved(awaiting)} ready for your release approval.`
        : `Review submitted${when}. ${approved(awaiting)} waiting for the team to approve the release. You'll be able to download ${awaiting === 1 ? 'it' : 'them'} then.`,
      action: team ? 'review' : undefined,
    })
  }

  if (released > 0) {
    banners.push({
      kind: 'released',
      chip: 'Released',
      tone: 'success',
      text: team
        ? `Release approved. ${fileCount(released)} released.${held ? ` ${fileCount(held)} ${were(held)} held back.` : ''}`
        : `The team approved the release. ${fileCount(released)} ${released === 1 ? 'is' : 'are'} ready to download.${held ? ` ${fileCount(held)} ${were(held)} held back.` : ''}`,
      action: team ? 'undo' : undefined,
    })
  } else if (held > 0 && awaiting === 0) {
    banners.push({
      kind: 'held',
      chip: 'Held back',
      tone: 'danger',
      text: `${fileCount(held)} ${were(held)} held back by the team.`,
      action: team ? 'undo' : undefined,
    })
  }

  return banners
}

export interface ReleaseRow {
  mediaId: string
  filename: string
  state: 'awaiting' | 'held'
}

/** Files the dialog lists: awaiting ones (checked to release) and the ones already held back. */
export function releaseRows(overview: ReleaseOverview | null): ReleaseRow[] {
  return (overview?.items ?? []).filter(
    (item): item is ReleaseRow => item.state === 'awaiting' || item.state === 'held',
  )
}