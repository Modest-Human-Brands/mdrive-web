import { ref, watch, type Ref } from 'vue'
import { ApiError } from '@/api/http'
import { putFile, uploadsApi } from '@/api/uploads'
import { versionsApi, type VersionItem } from '@/api/versions'
import { resolveMimeType } from '@/domain/upload'

export type VersionUploadState = 'idle' | 'uploading' | 'processing' | 'failed'

const POLL_MS = 2000
const POLL_MAX = 30
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const messageOf = (e: unknown) =>
  e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong. Try again.'

/** Version history of the open media, and uploading a new version of it. */
export function useVersions(mediaId: Ref<string | undefined>) {
  const versions = ref<VersionItem[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const state = ref<VersionUploadState>('idle')
  const progress = ref(0)
  const uploadError = ref<string | null>(null)
  let controller: AbortController | undefined

  async function load() {
    const id = mediaId.value
    if (!id) return
    loading.value = true
    error.value = null
    try {
      const result = await versionsApi.list(id)
      if (mediaId.value === id) versions.value = result.versions
    } catch (e) {
      if (mediaId.value === id) error.value = messageOf(e)
    } finally {
      loading.value = false
    }
  }

  /**
   * Uploads `file` as the next version, waits until the server has processed it and reloads the history.
   * Returns true when the new version is in place.
   */
  async function upload(file: File, note: string): Promise<boolean> {
    const id = mediaId.value
    if (!id || state.value !== 'idle') return false
    uploadError.value = null
    progress.value = 0
    state.value = 'uploading'
    controller = new AbortController()
    try {
      const mimeType = resolveMimeType(file)
      const started = await versionsApi.start(
        id,
        { filename: file.name, mimeType, sizeBytes: file.size },
        note.trim(),
      )
      const target = started.uploads[0]
      if (!target) throw new Error('No upload URL returned')
      await putFile(
        target.uploadUrl,
        file,
        mimeType,
        (p) => (progress.value = p),
        controller.signal,
      )
      progress.value = 100
      state.value = 'processing'
      await waitUntilProcessed(started.batchId, target.uploadId)
      await load()
      state.value = 'idle'
      return true
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') state.value = 'idle'
      else {
        uploadError.value = messageOf(e)
        state.value = 'failed'
      }
      return false
    }
  }

  async function waitUntilProcessed(batchId: string, uploadId: string) {
    for (let i = 0; i < POLL_MAX; i++) {
      await sleep(POLL_MS)
      try {
        const status = await uploadsApi.batchStatus(batchId)
        const remote = status.uploads.find((u) => u.uploadId === uploadId)
        if (remote?.status === 'completed') return
        if (remote?.status === 'failed') throw new Error(remote.error ?? 'Processing failed')
      } catch (e) {
        if (e instanceof Error && !(e instanceof ApiError)) throw e
        // transient: try again on the next tick
      }
    }
    // The file is stored; the server finishes processing in its own time.
  }

  /** Forgets a failed attempt, or stops one in flight. */
  function reset() {
    controller?.abort()
    state.value = 'idle'
    progress.value = 0
    uploadError.value = null
  }

  watch(mediaId, () => {
    versions.value = []
    error.value = null
    reset()
  })

  return { versions, loading, error, state, progress, uploadError, load, upload, reset }
}