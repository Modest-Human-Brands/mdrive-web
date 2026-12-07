import { computed, ref, shallowReactive } from 'vue'
import { defineStore } from 'pinia'
import { useUploader, type UploadEntry } from '@/composables/useUploader'

type Uploader = ReturnType<typeof useUploader>

/** Keeps uploads alive after the dialog or the project page is closed. */
export const useUploadsStore = defineStore('uploads', () => {
  const uploaders = shallowReactive(new Map<string, Uploader>())

  function forProject(projectId: string): Uploader {
    let uploader = uploaders.get(projectId)
    if (!uploader) {
      uploader = useUploader(ref(projectId))
      uploaders.set(projectId, uploader)
    }
    return uploader
  }

  const entries = computed(() => [...uploaders.values()].flatMap((u) => u.entries.value))
  const running = computed(() => [...uploaders.values()].some((u) => u.running.value))

  const dialogOpen = ref(false)
  const cardOpen = ref(false)

  /** Hides the card and forgets finished uploads; failed ones stay for a retry. */
  function dismiss() {
    cardOpen.value = false
    for (const u of uploaders.values()) clearFinished(u)
  }

  function clearFinished(u: Uploader) {
    if (!u.running.value && !u.entries.value.some((e) => e.status === 'failed')) u.reset()
  }

  const owner = (entry: UploadEntry) =>
    [...uploaders.values()].find((u) => u.entries.value.some((e) => e.key === entry.key))

  /** Uploads a failed file again, from whichever project it belongs to. */
  const retry = (entry: UploadEntry) => void owner(entry)?.retry(entry)

  /** Cancels a running file or drops a finished one from the list. */
  const remove = (entry: UploadEntry) => owner(entry)?.remove(entry)

  return {
    forProject,
    entries,
    running,
    dialogOpen,
    cardOpen,
    dismiss,
    clearFinished,
    retry,
    remove,
  }
})