import { ref, type Ref } from 'vue'
import { ApiError } from '@/api/http'
import { projectsApi, type ReleaseOverview } from '@/api/projects'

const PAGE = 100

function messageOf(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Something went wrong. Try again.'
}

/** Release state of a project: the request, the team's decision and undo. */
export function useRelease(projectId: Ref<string>, onChange: () => Promise<void> | void) {
  const overview = ref<ReleaseOverview | null>(null)
  const busy = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    try {
      overview.value = await projectsApi.releaseOverview(projectId.value)
    } catch {
      // The banner is optional: a project without a request simply shows none.
      overview.value = null
    }
  }

  async function run<T extends ReleaseOverview>(task: () => Promise<T>): Promise<T | null> {
    busy.value = true
    error.value = null
    try {
      const result = await task()
      overview.value = result
      await onChange()
      return result
    } catch (e) {
      error.value = messageOf(e)
      return null
    } finally {
      busy.value = false
    }
  }

  /** Client: sends every approved file of the project for release. Returns how many were sent. */
  async function requestApproved(): Promise<number | null> {
    const ids: string[] = []
    try {
      for (let page = 1; ; page++) {
        const result = await projectsApi.media(projectId.value, {
          status: 'approved',
          page,
          limit: PAGE,
        })
        ids.push(...result.data.map((m) => m.id))
        if (ids.length >= result.totalItems || result.data.length === 0) break
      }
    } catch (e) {
      error.value = messageOf(e)
      return null
    }
    if (ids.length === 0) return 0
    return (await run(() => projectsApi.requestRelease(projectId.value, ids))) ? ids.length : null
  }

  const release = (holdBack: string[]) => run(() => projectsApi.release(projectId.value, holdBack))
  const undo = () => run(() => projectsApi.undoRelease(projectId.value))

  return { overview, busy, error, load, requestApproved, release, undo }
}