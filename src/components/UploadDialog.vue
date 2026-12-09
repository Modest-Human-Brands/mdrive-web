<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { UploadEntry } from '@/composables/useUploader'
import { ACCEPT, ACCEPTED_LABEL, entryChip as chip } from '@/domain/upload'
import { useUploadsStore } from '@/stores/uploads'
import IconCloudUpload from '~icons/lucide/cloud-upload'
import IconFilm from '~icons/lucide/film'
import IconImage from '~icons/lucide/image'
import IconX from '~icons/lucide/x'

const props = defineProps<{ open: boolean; projectId: string; projectName: string }>()
const emit = defineEmits<{ close: []; uploaded: [] }>()

const uploads = useUploadsStore()
const uploader = computed(() => uploads.forProject(props.projectId))
const entries = computed(() => uploader.value.entries.value)
const rejected = computed(() => uploader.value.rejected.value)
const running = computed(() => uploader.value.running.value)

const input = ref<HTMLInputElement>()
const dragging = ref(false)

/** Files wait in the list until Upload is pressed. */
function addFiles(files: File[]) {
  uploader.value.add(files)
}

const queued = computed(() => entries.value.filter((e) => e.status === 'ready'))

function onPick(e: Event) {
  const el = e.target as HTMLInputElement
  addFiles([...(el.files ?? [])])
  el.value = ''
}

function onDrop(e: DragEvent) {
  dragging.value = false
  addFiles([...(e.dataTransfer?.files ?? [])])
}

function actionFor(entry: UploadEntry): { label: string; run: () => void } | null {
  const current = uploader.value
  if (entry.status === 'failed') return { label: 'Retry', run: () => void current.retry(entry) }
  if (entry.status === 'processing') return null
  const label = entry.status === 'uploading' ? 'Cancel' : 'Remove'
  return { label, run: () => current.remove(entry) }
}

/** Starts the queued files, then closes the dialog; the uploads continue in the progress card. */
function upload() {
  const current = uploader.value
  void current.start(queued.value)
  hide()
}

/** Closing without Upload drops the files that never started; uploads already running carry on in the card. */
function close() {
  for (const entry of queued.value) uploader.value.remove(entry)
  hide()
}

/** Closes the dialog and leaves the uploads running, shown in the progress card. */
function hide() {
  // Failed files stay in the card so they can be retried there.
  if (running.value || entries.value.some((e) => e.status === 'failed')) uploads.cardOpen = true
  else uploads.clearFinished(uploader.value)
  emit('close')
}

/** Stops whatever is still uploading and empties the list. */
function cancel() {
  const interrupted = running.value
  uploader.value.reset()
  // Some files may have arrived before the cancel.
  if (interrupted) emit('uploaded')
  emit('close')
}

watch(
  () => props.open,
  (open) => {
    uploads.dialogOpen = open
    if (open) uploads.cardOpen = false
  },
  { immediate: true },
)

// Refresh the grid when this project's uploads finish, with the dialog open or not.
watch(running, (now, before) => {
  if (before && !now && uploader.value.hasUploaded.value) emit('uploaded')
})

// Leaving the project page with the dialog open keeps the uploads visible.
onBeforeUnmount(() => {
  if (!props.open) return
  uploads.dialogOpen = false
  uploads.cardOpen = running.value
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-title"
      @keydown.esc="close"
    >
      <div
        class="w-full max-w-lg overflow-hidden rounded-2xl border border-border-strong bg-raised shadow-2xl"
      >
        <div class="space-y-5 p-6">
          <div class="relative space-y-1 text-center">
            <h2 id="upload-title" class="text-xl font-medium">Upload media</h2>
            <p class="text-sm text-muted">Add photos and videos to {{ projectName }}.</p>
            <button
              type="button"
              class="absolute -top-1 -right-1 cursor-pointer text-muted hover:text-white"
              aria-label="Close"
              @click="close"
            >
              <IconX aria-hidden="true" />
            </button>
          </div>

          <div
            class="grid justify-items-center gap-1.5 rounded-xl border border-dashed px-6 py-4 text-center"
            :class="dragging ? 'border-primary bg-primary/10' : 'border-border-strong bg-canvas'"
            @dragover.prevent="dragging = true"
            @dragleave="dragging = false"
            @drop.prevent="onDrop"
          >
            <IconCloudUpload class="text-[1.75rem]" aria-hidden="true" />
            <p class="text-sm">Drag and drop media to upload</p>
            <p class="text-xs text-muted">or, click to browse ({{ ACCEPTED_LABEL }})</p>
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-border-strong bg-raised px-6 py-2 text-sm font-medium hover:bg-panel"
              @click="input?.click()"
            >
              Select files
            </button>
            <input
              ref="input"
              type="file"
              multiple
              :accept="ACCEPT"
              class="hidden"
              data-test="file-input"
              @change="onPick"
            />
          </div>

          <ul v-if="rejected.length" class="space-y-0.5 text-xs text-danger" role="alert">
            <li v-for="line in rejected" :key="line">{{ line }}</li>
          </ul>

          <ul v-if="entries.length" class="max-h-64 space-y-5 overflow-y-auto">
            <li
              v-for="entry in entries"
              :key="entry.key"
              class="rounded-xl border border-border-strong bg-canvas px-3.5 py-2.5"
              data-test="file-row"
            >
              <div class="flex min-h-9 items-center gap-3">
                <component
                  :is="entry.file.type.startsWith('video') ? IconFilm : IconImage"
                  class="shrink-0"
                  aria-hidden="true"
                />
                <span class="min-w-0 truncate text-sm font-medium">{{ entry.file.name }}</span>
                <span
                  class="shrink-0 rounded-full px-2 py-1 text-xs font-medium text-white"
                  :class="chip(entry).cls"
                >
                  {{ chip(entry).text }}
                </span>
                <button
                  v-if="actionFor(entry)"
                  type="button"
                  class="ml-auto shrink-0 cursor-pointer px-4 py-2 text-sm font-medium text-muted hover:text-white"
                  :aria-label="`${actionFor(entry)!.label} ${entry.file.name}`"
                  @click="actionFor(entry)!.run()"
                >
                  {{ actionFor(entry)!.label }}
                </button>
              </div>
              <p v-if="entry.error" class="text-xs text-danger">{{ entry.error }}</p>
            </li>
          </ul>
        </div>

        <div class="flex items-center justify-between border-t border-border-strong px-6 py-4">
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-border-strong bg-raised px-6 py-2 text-sm font-medium text-soft hover:text-white"
            @click="cancel"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="!queued.length"
            class="cursor-pointer rounded-lg bg-white px-6 py-2 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:bg-panel disabled:text-muted"
            data-test="upload"
            @click="upload"
          >
            Upload
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>