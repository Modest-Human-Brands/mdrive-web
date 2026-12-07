import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { ApiError } from '@/api/http'
import { mediaApi, type ZipJob } from '@/api/media'

const POLL_MS = 2000

/** The zip being prepared or ready to save. One at a time; it lives on after the project page is closed. */
export const useZipStore = defineStore('zip', () => {
  const job = ref<ZipJob | null>(null)
  /** Shown name of the zip (the project name) */
  const name = ref('')
  const error = ref<string | null>(null)
  const starting = ref(false)

  const preparing = computed(() => starting.value || job.value?.state === 'preparing')
  const visible = computed(() => !!job.value || starting.value || !!error.value)

  let timer: ReturnType<typeof setTimeout> | undefined
  let generation = 0

  function stop() {
    generation += 1
    clearTimeout(timer)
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
    } catch (e) {
      if (mine !== generation) return
      error.value = e instanceof ApiError ? e.message : 'Could not check the zip. Try again.'
      job.value = null
    }
  }

  async function start(projectId: string, projectName: string, mediaIds: string[]) {
    stop()
    const mine = generation
    error.value = null
    job.value = null
    name.value = projectName
    starting.value = true
    try {
      const created = await mediaApi.startZip(projectId, mediaIds)
      if (mine !== generation) return
      job.value = created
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
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.rel = 'noopener'
    a.target = '_blank'
    document.body.append(a)
    a.click()
    a.remove()
  }

  function dismiss() {
    stop()
    job.value = null
    error.value = null
    starting.value = false
  }

  return { job, name, error, starting, preparing, visible, start, save, dismiss }
})