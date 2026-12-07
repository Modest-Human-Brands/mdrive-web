import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { ApiError } from '@/api/http'
import { mediaApi, type ZipJob } from '@/api/media'
import { ZIP_EXPIRING_SEC } from '@/domain/media'

const POLL_MS = 2000
const TICK_MS = 1000

/** The zip being prepared or ready to save. One at a time; it lives on after the project page is closed. */
export const useZipStore = defineStore('zip', () => {
  const job = ref<ZipJob | null>(null)
  /** Shown name of the zip (the project name) */
  const name = ref('')
  const error = ref<string | null>(null)
  const starting = ref(false)
  /** The server dropped the zip (410) or its time ran out */
  const gone = ref(false)
  const now = ref(Date.now())
  let last: { projectId: string; mediaIds: string[] } | null = null

  const preparing = computed(() => starting.value || job.value?.state === 'preparing')
  /** Seconds the finished zip stays available; null when the server gave no end time. */
  const secondsLeft = computed(() => {
    const until = job.value?.availableUntil
    if (job.value?.state !== 'ready' || !until) return null
    const end = new Date(until).getTime()
    return Number.isNaN(end) ? null : Math.max(0, Math.floor((end - now.value) / 1000))
  })
  const expired = computed(() => gone.value || secondsLeft.value === 0)
  const expiring = computed(
    () => !expired.value && secondsLeft.value !== null && secondsLeft.value <= ZIP_EXPIRING_SEC,
  )
  const visible = computed(() => !!job.value || starting.value || !!error.value)

  let timer: ReturnType<typeof setTimeout> | undefined
  let ticker: ReturnType<typeof setInterval> | undefined
  let generation = 0

  function stop() {
    generation += 1
    clearTimeout(timer)
    clearInterval(ticker)
    ticker = undefined
  }

  /** Counts down a ready zip once a second until it is gone. */
  function tick(mine: number) {
    clearInterval(ticker)
    now.value = Date.now()
    ticker = setInterval(() => {
      if (mine !== generation) return
      now.value = Date.now()
      if (expired.value) clearInterval(ticker)
    }, TICK_MS)
  }

  async function poll(id: string, mine: number) {
    if (mine !== generation) return
    try {
      const next = await mediaApi.zipStatus(id)
      if (mine !== generation) return
      job.value = next
      if (next.state === 'failed') {
        error.value = next.error ?? 'The zip could not be built. Try again.'
        job.value = null
      } else if (next.state === 'preparing') timer = setTimeout(() => void poll(id, mine), POLL_MS)
      else if (next.availableUntil) tick(mine)
    } catch (e) {
      if (mine !== generation) return
      if (e instanceof ApiError && e.status === 410) gone.value = true
      error.value = e instanceof ApiError ? e.message : 'Could not check the zip. Try again.'
      job.value = null
    }
  }

  async function start(projectId: string, projectName: string, mediaIds: string[]) {
    stop()
    const mine = generation
    error.value = null
    gone.value = false
    last = { projectId, mediaIds }
    job.value = null
    name.value = projectName
    starting.value = true
    try {
      const created = await mediaApi.startZip(projectId, mediaIds)
      if (mine !== generation) return
      job.value = created
      if (created.state === 'ready' && created.availableUntil) tick(mine)
      void poll(created.jobId, mine)
    } catch (e) {
      if (mine === generation)
        error.value = e instanceof ApiError ? e.message : 'Could not start the zip.'
    } finally {
      if (mine === generation) starting.value = false
    }
  }

  /** Starts the browser download of a finished zip. */
  function save() {
    const url = job.value?.url
    if (!url || expired.value) return
    const a = document.createElement('a')
    a.href = url
    a.rel = 'noopener'
    a.target = '_blank'
    document.body.append(a)
    a.click()
    a.remove()
  }

  /** Builds the same zip again after it expired. */
  function retry() {
    if (last) void start(last.projectId, name.value, last.mediaIds)
  }

  function dismiss() {
    stop()
    job.value = null
    error.value = null
    gone.value = false
    starting.value = false
  }

  return {
    job,
    name,
    error,
    starting,
    preparing,
    now,
    secondsLeft,
    expired,
    expiring,
    visible,
    start,
    save,
    retry,
    dismiss,
  }
})