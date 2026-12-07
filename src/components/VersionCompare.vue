<script setup lang="ts">
import type { VersionItem } from '@/api/versions'
import { versionTime, versionTitle } from '@/domain/versions'

defineProps<{ older: VersionItem; newer: VersionItem; video: boolean }>()
</script>

<template>
  <div
    class="grid min-h-0 flex-1 grid-cols-1 items-center gap-px overflow-hidden sm:grid-cols-2"
    data-test="compare"
  >
    <figure
      v-for="(v, i) in [older, newer]"
      :key="v.version"
      class="relative flex h-full min-h-0 items-center justify-center bg-panel"
    >
      <figcaption
        class="absolute top-4 left-4 z-10 rounded-full px-3 py-1 text-xs font-medium text-white"
        :class="i === 1 ? 'bg-primary' : 'bg-canvas/80'"
      >
        {{ versionTitle(v) }} · {{ versionTime(v.uploadedAt) }}
      </figcaption>
      <video
        v-if="video"
        :src="v.url"
        controls
        muted
        class="max-h-[60vh] max-w-full object-contain"
      />
      <img
        v-else
        :src="v.url"
        :alt="`${versionTitle(v)}: ${v.filename}`"
        class="max-h-[60vh] max-w-full object-contain"
      />
    </figure>
  </div>
</template>