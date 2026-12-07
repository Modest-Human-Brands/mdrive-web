import { computed, ref, watch, type Ref } from 'vue'
import { ApiError } from '@/api/http'
import { mediaApi, type ReviewDecision } from '@/api/media'
import { projectsApi, type MediaItem, type ProjectDetail } from '@/api/projects'
import {
  exportFilename,
  exportUrl,
  reviewCounts,
  tabStatuses,
  type ExportKey,
  type ReviewStatus,
} from '@/domain/media'

const PAGE_SIZE = 24

function startDownload(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  a.target = '_blank'
  document.body.append(a)
  a.click()
  a.remove()
}

function messageOf(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Something went wrong. Try again.'
}

export function useProjectMedia(projectId: Ref<string>) {
  const project = ref<ProjectDetail | null>(null)
  const items = ref<MediaItem[]>([])
  const totalItems = ref(0)
  const page = ref(1)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const status = ref<ReviewStatus | undefined>(undefined)
  const sort = ref<'date_desc' | 'date_asc'>('date_desc')

  const counts = computed(() => (project.value ? reviewCounts(project.value.mediaSummary) : null))
  const hasMore = computed(() => items.value.length < totalItems.value)

  let controller: AbortController | undefined

  async function loadPage(next: number) {
    controller?.abort()
    controller = new AbortController()
    loading.value = true
    error.value = null
    try {
      const result = await projectsApi.media(
        projectId.value,
        {
          status: status.value && tabStatuses(status.value),
          sort: sort.value,
          page: next,
          limit: PAGE_SIZE,
        },
        controller.signal,
      )
      items.value = next === 1 ? result.data : [...items.value, ...result.data]
      totalItems.value = result.totalItems
      page.value = next
      loading.value = false
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      error.value = messageOf(e)
      loading.value = false
    }
  }

  async function loadProject() {
    try {
      project.value = await projectsApi.get(projectId.value)
    } catch (e) {
      error.value = messageOf(e)
    }
  }

  async function load() {
    items.value = []
    await Promise.all([loadProject(), loadPage(1)])
  }

  /** Reloads the counts and the first page without blanking the grid. */
  async function refresh() {
    await Promise.all([loadProject(), loadPage(1)])
  }

  const actionError = ref<string | null>(null)

  /** Optimistically sets the status, rolls back on failure, then refreshes the counts. */
  async function setStatus(id: string, next: ReviewDecision) {
    const item = items.value.find((i) => i.id === id)
    if (!item) return
    const previous = item.status
    item.status = next
    actionError.value = null
    try {
      await mediaApi.setStatus([id], next)
      await loadProject()
    } catch (e) {
      item.status = previous
      actionError.value = messageOf(e)
    }
  }

  /** Team: deletes or moves files, then reloads the list and counts. Returns whether it worked. */
  const working = ref(false)
  async function change(run: () => Promise<unknown>): Promise<boolean> {
    working.value = true
    actionError.value = null
    try {
      await run()
      await refresh()
      return true
    } catch (e) {
      actionError.value = messageOf(e)
      return false
    } finally {
      working.value = false
    }
  }
  const remove = (ids: string[]) => change(() => mediaApi.remove(ids))
  const move = (ids: string[], targetProjectId: string) =>
    change(() => mediaApi.move(ids, targetProjectId))

  /** Fetches presigned URLs and starts a browser download for each. */
  async function download(ids: string[]) {
    actionError.value = null
    try {
      const { assets } = await mediaApi.downloads(projectId.value, ids)
      for (const asset of assets) startDownload(asset.downloadUrl, asset.filename)
    } catch (e) {
      actionError.value = messageOf(e)
    }
  }

  /** Saves a photo as another format or size, made by the image route. */
  async function exportAs(id: string, key: Exclude<ExportKey, 'original'>) {
    actionError.value = null
    const item = items.value.find((i) => i.id === id)
    const url = item && exportUrl(item.url, key)
    if (!item || !url) return
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(String(res.status))
      const href = URL.createObjectURL(await res.blob())
      startDownload(href, exportFilename(item.filename, key))
      setTimeout(() => URL.revokeObjectURL(href), 10_000)
    } catch {
      actionError.value = 'Could not export this file. Try again.'
    }
  }

  /** Deep links: keeps loading pages (bounded) until the item is in the list. */
  async function ensureLoaded(id: string, maxPages = 10) {
    for (let i = 0; i < maxPages; i++) {
      if (items.value.some((item) => item.id === id) || !hasMore.value || error.value) return
      await loadPage(page.value + 1)
    }
  }

  const loadMore = () => (hasMore.value && !loading.value ? loadPage(page.value + 1) : undefined)

  watch([status, sort], () => void loadPage(1))
  watch(projectId, () => void load())

  return {
    project,
    items,
    loading,
    error,
    actionError,
    status,
    sort,
    counts,
    hasMore,
    load,
    refresh,
    loadMore,
    setStatus,
    working,
    remove,
    move,
    download,
    exportAs,
    ensureLoaded,
  }
}