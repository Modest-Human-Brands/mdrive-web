<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { fileCount } from '@/domain/media'
import { formatBytes, timeLeft, uploadProgress } from '@/domain/upload'
import { useUploadsStore } from '@/stores/uploads'
import IconArrowUp from '~icons/lucide/arrow-up'
import IconX from '~icons/lucide/x'

const TICKS = 56

const uploads = useUploadsStore()
const totals = computed(() => uploadProgress(uploads.entries))
const visible = computed(() => uploads.cardOpen && !uploads.dialogOpen && !!uploads.entries.length)

/** Where and when the current run started, for the time estimate. */
const start = ref({ bytes: 0, at: 0 })
const eta = computed(() => {
  const { sentBytes, totalBytes } = totals.value
  return timeLeft(
    sentBytes - start.value.bytes,
    totalBytes - sentBytes,
    Date.now() - start.value.at,
  )
})

const title = computed(() => {
  const { files, failedFiles } = totals.value
  if (uploads.running) return `Uploading ${fileCount(files)}`
  return failedFiles ? `${fileCount(failedFiles)} failed to upload` : 'Upload complete'
})

const warnOnLeave = (e: BeforeUnloadEvent) => e.preventDefault()

watch(
  () => uploads.running,
  (running) => {
    if (running) {
      start.value = { bytes: totals.value.sentBytes, at: Date.now() }
      window.addEventListener('beforeunload', warnOnLeave)
    } else window.removeEventListener('beforeunload', warnOnLeave)
  },
  { immediate: true },
)
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnOnLeave))
</script>

<template>
  <section
    v-if="visible"
    class="fixed bottom-6 left-6 z-30 w-[25rem] max-w-[calc(100vw-3rem)] space-y-3 rounded-2xl border border-border-strong bg-raised p-4 shadow-2xl"
    aria-labelledby="upload-card-title"
  >
    <div class="flex items-center gap-2">
      <IconArrowUp aria-hidden="true" />
      <h2 id="upload-card-title" class="font-medium" role="status">{{ title }}</h2>
      <button
        type="button"
        class="ml-auto cursor-pointer text-soft hover:text-white"
        aria-label="Dismiss"
        @click="uploads.dismiss()"
      >
        <IconX aria-hidden="true" />
      </button>
    </div>

    <template v-if="uploads.running">
      <div class="space-y-0.5 text-sm">
        <p class="font-medium">
          {{ formatBytes(Math.round(totals.sentBytes)) }} of
          {{ formatBytes(totals.totalBytes) }} uploaded
        </p>
        <p class="text-muted">Keep this tab open until it finishes.</p>
      </div>
      <div
        class="flex h-5 justify-between"
        role="progressbar"
        aria-label="Upload progress"
        :aria-valuenow="totals.percent"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <span
          v-for="tick in TICKS"
          :key="tick"
          class="w-0.5 rounded-full"
          :class="tick <= (totals.percent * TICKS) / 100 ? 'bg-primary' : 'bg-border-strong'"
        />
      </div>
      <div class="flex justify-between gap-3 text-sm text-muted">
        <span>
          {{ totals.sentFiles }} of {{ fileCount(totals.files)
          }}<template v-if="eta"> · {{ eta }}</template>
        </span>
        <span>{{ totals.percent }}%</span>
      </div>
    </template>
    <p v-else class="text-sm text-muted">
      {{
        totals.failedFiles
          ? 'Open + New on the project to retry.'
          : `${fileCount(totals.files)} uploaded.`
      }}
    </p>
  </section>
</template>