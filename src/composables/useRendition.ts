import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { mediaApi, type RenditionState } from '@/api/media'

const POLL_MS = 4000
/** Stops asking after about ten minutes; the original keeps playing either way. */
const MAX_POLLS = 150

/**
 * Follows the optimised version of the open video: Drive plays the original while MMedia makes it, and this reports
 * `processing`, `ready` or `failed` so the viewer can say so. Silent when the call fails (the badge just stays away).
 */
export function useRendition(mediaId: Ref<string | undefined>, enabled: Ref<boolean>) {
  const state = ref<RenditionState>('none')
  const error = ref('')
  /** DASH manifest on the CDN, once the optimised version is ready. */
  const manifestUrl = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | undefined
  let polls = 0

  function stop() {
    clearTimeout(timer)
    controller?.abort()
    timer = undefined
  }

  async function poll(id: string) {
    controller = new AbortController()
    try {
      const result = await mediaApi.rendition(id, controller.signal)
      if (mediaId.value !== id) return
      state.value = result.state
      error.value = result.error ?? ''
      manifestUrl.value = result.manifestUrl ?? ''
    } catch {
      return
    }
    polls += 1
    if (state.value !== 'ready' && state.value !== 'failed' && polls < MAX_POLLS) {
      timer = setTimeout(() => void poll(id), POLL_MS)
    }
  }

  function start() {
    stop()
    state.value = 'none'
    error.value = ''
    manifestUrl.value = ''
    polls = 0
    if (enabled.value && mediaId.value) void poll(mediaId.value)
  }

  /** Forgets a failed attempt and follows the next one; the caller reloads the picture to start it. */
  async function retry() {
    const id = mediaId.value
    if (!id) return
    try {
      await mediaApi.resetRendition(id)
    } catch {
      return
    }
    start()
  }

  watch([mediaId, enabled], start, { immediate: true })
  onBeforeUnmount(stop)

  return { state, error, manifestUrl, retry }
}