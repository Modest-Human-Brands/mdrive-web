<script setup lang="ts">
import { computed } from 'vue'
import type { ReleaseOverview } from '@/api/projects'
import { releaseBanners } from '@/domain/release'

const props = defineProps<{ overview: ReleaseOverview | null; team: boolean; busy: boolean }>()
const emit = defineEmits<{ review: []; undo: [] }>()

const banners = computed(() =>
  props.overview ? releaseBanners(props.overview.summary, props.team, props.overview.request) : [],
)
</script>

<template>
  <div v-if="banners.length" class="-mx-6 space-y-px">
    <div
      v-for="banner in banners"
      :key="banner.kind"
      class="flex flex-wrap items-center gap-3 bg-raised px-6 py-3 text-sm"
      role="status"
    >
      <span
        class="rounded-full px-2.5 py-1 text-xs font-medium text-white"
        :class="{
          'bg-warning': banner.tone === 'warning',
          'bg-success': banner.tone === 'success',
          'bg-danger-strong': banner.tone === 'danger',
        }"
      >
        {{ banner.chip }}
      </span>
      <p class="min-w-0 flex-1">{{ banner.text }}</p>
      <button
        v-if="banner.action === 'review'"
        type="button"
        :disabled="busy"
        class="cursor-pointer rounded-lg bg-white px-4 py-2 text-sm font-medium text-canvas disabled:opacity-40"
        @click="emit('review')"
      >
        Review release
      </button>
      <button
        v-else-if="banner.action === 'undo'"
        type="button"
        :disabled="busy"
        class="cursor-pointer rounded-lg border border-border-strong px-4 py-2 text-sm font-medium text-soft hover:text-white disabled:opacity-40"
        @click="emit('undo')"
      >
        Undo release
      </button>
    </div>
  </div>
</template>