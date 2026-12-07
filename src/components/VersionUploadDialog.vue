<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { VersionUploadState } from '@/composables/useVersions'
import { ACCEPT, ACCEPTED_LABEL, formatBytes } from '@/domain/upload'
import { validateNewVersion } from '@/domain/versions'
import IconCloudUpload from '~icons/lucide/cloud-upload'
import IconText from '~icons/lucide/text-align-start'
import IconX from '~icons/lucide/x'

const props = defineProps<{
  open: boolean
  filename: string
  /** Version the media shows now */
  currentVersion: number
  kind: 'photo' | 'video' | 'audio'
  state: VersionUploadState
  progress: number
  error: string | null
}>()
const emit = defineEmits<{ close: []; submit: [file: File, note: string] }>()

const file = ref<File | null>(null)
const note = ref('')
const problem = ref<string | null>(null)
const dragging = ref(false)
const input = ref<HTMLInputElement>()

const next = computed(() => props.currentVersion + 1)
const busy = computed(() => props.state === 'uploading' || props.state === 'processing')
const status = computed(() =>
  props.state === 'uploading'
    ? `Uploading ${props.progress}%`
    : props.state === 'processing'
      ? 'Processing the new version…'
      : '',
)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    file.value = null
    note.value = ''
    problem.value = null
  },
)

function pick(files: File[]) {
  const first = files[0]
  if (!first) return
  problem.value = validateNewVersion(first, props.kind)
  file.value = problem.value ? null : first
}

function onPick(e: Event) {
  const el = e.target as HTMLInputElement
  pick([...(el.files ?? [])])
  el.value = ''
}

function onDrop(e: DragEvent) {
  dragging.value = false
  if (!busy.value) pick([...(e.dataTransfer?.files ?? [])])
}

function close() {
  if (!busy.value) emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-upload-title"
      @keydown.esc="close"
    >
      <form
        class="w-full max-w-lg overflow-hidden rounded-2xl border border-border-strong bg-raised shadow-2xl"
        @submit.prevent="file && emit('submit', file, note.trim())"
      >
        <div class="space-y-5 p-6">
          <div class="relative space-y-1 text-center">
            <h2 id="version-upload-title" class="text-xl font-medium">Upload new version</h2>
            <p class="text-sm text-muted">
              Replaces {{ filename }} as the current file (v{{ currentVersion }} → v{{ next }}).
            </p>
            <button
              type="button"
              class="absolute -top-1 -right-1 cursor-pointer text-muted hover:text-white disabled:opacity-40"
              aria-label="Close"
              :disabled="busy"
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
            <template v-if="file">
              <p class="max-w-full truncate text-sm font-medium">{{ file.name }}</p>
              <p class="text-xs text-muted">{{ formatBytes(file.size) }}</p>
            </template>
            <template v-else>
              <p class="text-sm">Drag and drop the revised file</p>
              <p class="text-xs text-muted">or, click to browse ({{ ACCEPTED_LABEL }})</p>
            </template>
            <button
              type="button"
              :disabled="busy"
              class="cursor-pointer rounded-lg border border-border-strong bg-raised px-6 py-2 text-sm font-medium hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
              @click="input?.click()"
            >
              {{ file ? 'Choose another' : 'Select files' }}
            </button>
            <input
              ref="input"
              type="file"
              :accept="ACCEPT"
              class="hidden"
              data-test="version-file-input"
              @change="onPick"
            />
          </div>

          <p v-if="problem" class="text-xs text-danger" role="alert">{{ problem }}</p>

          <label class="flex flex-wrap items-start gap-x-3 gap-y-1 border-b border-white/10 py-2">
            <span class="flex w-44 items-center gap-2 text-sm text-muted">
              <IconText class="opacity-60" aria-hidden="true" />
              Changes <span class="text-xs">in history</span>
            </span>
            <textarea
              v-model="note"
              rows="2"
              maxlength="1000"
              :disabled="busy"
              placeholder="What changed in this version"
              class="min-w-44 flex-1 resize-none rounded bg-transparent text-sm outline-none focus-visible:outline-1 focus-visible:outline-solid focus-visible:outline-border-strong"
            />
          </label>

          <p v-if="status" class="text-sm text-info" role="status">{{ status }}</p>
          <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>
        </div>

        <div class="flex items-center justify-between border-t border-border-strong px-6 py-4">
          <button
            type="button"
            :disabled="busy"
            class="cursor-pointer rounded-lg border border-border-strong bg-raised px-6 py-2 text-sm font-medium text-soft hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            @click="close"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="!file || busy"
            class="cursor-pointer rounded-lg bg-white px-6 py-2 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:bg-panel disabled:text-muted"
          >
            {{ busy ? 'Uploading…' : `Upload version ${next}` }}
          </button>
        </div>
      </form>
    </div>
  </Teleport>
</template>