<script setup lang="ts">
import { computed } from 'vue'
import { fileCount, formatTimeLeft, linkValidity } from '@/domain/media'
import { formatBytes } from '@/domain/upload'
import { useZipStore } from '@/stores/zip'
import IconArrowDown from '~icons/lucide/arrow-down'
import IconX from '~icons/lucide/x'

const TICKS = 56

const zip = useZipStore()
const ready = computed(() => zip.job?.state === 'ready')
const title = computed(() => {
  if (zip.expired) return 'Zip expired'
  if (zip.error) return 'Download failed'
  return ready.value ? 'Download ready' : 'Preparing download'
})
const left = computed(() => (zip.secondsLeft === null ? '' : formatTimeLeft(zip.secondsLeft)))
const filename = computed(() => `${zip.name || 'Download'}.zip`)
</script>

<template>
  <section
    v-if="zip.visible"
    class="fixed right-6 bottom-6 z-30 w-[25rem] max-w-[calc(100vw-3rem)] space-y-3 rounded-2xl border border-border-strong bg-raised p-4 shadow-2xl"
    aria-labelledby="zip-card-title"
  >
    <div class="flex items-center gap-2">
      <IconArrowDown aria-hidden="true" />
      <h2 id="zip-card-title" class="font-medium" role="status">{{ title }}</h2>
      <button
        type="button"
        class="ml-auto cursor-pointer text-soft hover:text-white"
        aria-label="Dismiss"
        @click="zip.dismiss()"
      >
        <IconX aria-hidden="true" />
      </button>
    </div>

    <template v-if="zip.expired">
      <div class="space-y-0.5 text-sm">
        <p class="font-medium">This zip is no longer available.</p>
        <p class="text-muted">Prepare it again to get a new link.</p>
      </div>
      <div class="flex h-5 justify-between" aria-hidden="true">
        <span v-for="tick in TICKS" :key="tick" class="w-0.5 rounded-full bg-border-strong" />
      </div>
      <div class="flex justify-between gap-3 text-sm text-muted">
        <span class="truncate">{{ filename }}</span>
        <span>Expired</span>
      </div>
      <button
        type="button"
        class="w-full cursor-pointer rounded-lg py-2 text-sm font-medium hover:bg-panel"
        @click="zip.retry()"
      >
        Prepare again
      </button>
    </template>

    <p v-else-if="zip.error" class="text-sm text-danger" role="alert">{{ zip.error }}</p>

    <template v-else>
      <div class="space-y-0.5 text-sm">
        <p v-if="ready" class="font-medium">
          {{ zip.job?.bytes ? `${formatBytes(zip.job.bytes)} zip is ready` : 'Your zip is ready' }}
        </p>
        <p v-if="ready && zip.expiring" class="text-warning">Expires in {{ left }}. Save it now.</p>
        <p v-else class="text-muted">
          <template v-if="ready && left">Available for {{ left }}.</template>
          <template v-else-if="ready">{{ linkValidity(zip.job?.expiresIn) }}</template>
          <template v-else>
            Zipping {{ fileCount(zip.job?.fileCount ?? 0) }}. Keep this tab open.
          </template>
        </p>
      </div>
      <div
        class="flex h-5 justify-between"
        role="progressbar"
        aria-label="Zip progress"
        :aria-valuenow="ready ? 100 : undefined"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <span
          v-for="tick in TICKS"
          :key="tick"
          class="w-0.5 rounded-full"
          :class="ready ? (zip.expiring ? 'bg-warning' : 'bg-success') : 'animate-pulse bg-primary'"
          :style="ready ? undefined : { animationDelay: `${tick * 40}ms` }"
        />
      </div>
      <div class="flex justify-between gap-3 text-sm text-muted">
        <span class="truncate">{{ filename }}</span>
        <span>{{ ready ? '100%' : '' }}</span>
      </div>
      <button
        v-if="ready"
        type="button"
        class="w-full cursor-pointer rounded-lg py-2 text-sm font-medium hover:bg-panel"
        @click="zip.save()"
      >
        Save zip
      </button>
    </template>
  </section>
</template>