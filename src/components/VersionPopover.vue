<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { VersionItem } from '@/api/versions'
import type { MediaItem } from '@/api/projects'
import { mediaStatusLabel, mediaStatusTone } from '@/domain/media'
import { formatBytes } from '@/domain/upload'
import { oldestFirst, versionTick, versionTime, versionTitle } from '@/domain/versions'
import IconChevronLeft from '~icons/lucide/chevron-left'
import IconChevronRight from '~icons/lucide/chevron-right'

const props = defineProps<{
  versions: VersionItem[]
  status: MediaItem['status']
  /** Whether there is a second version to set the picked one against */
  canCompare: boolean
}>()
const emit = defineEmits<{ compare: [version: number]; close: [] }>()

const sorted = computed(() => oldestFirst(props.versions))
const index = ref(0)
const details = ref(false)

watch(
  sorted,
  (list) => {
    index.value = Math.max(0, list.length - 1)
  },
  { immediate: true },
)

const picked = computed(() => sorted.value[index.value])

const tone = computed(
  () =>
    ({
      warning: 'bg-warning',
      success: 'bg-success',
      danger: 'bg-danger-strong',
      neutral: 'bg-border-strong',
    })[mediaStatusTone(props.status)],
)

const step = (by: 1 | -1) => {
  const next = index.value + by
  if (next >= 0 && next < sorted.value.length) index.value = next
}
</script>

<template>
  <div
    v-if="picked"
    class="w-110 max-w-[92vw] space-y-3 rounded-2xl border border-border-strong bg-canvas p-4 shadow-2xl"
    role="dialog"
    aria-label="Version history"
    data-test="version-popover"
    @keydown.esc.stop="emit('close')"
  >
    <div class="flex items-baseline justify-between gap-3">
      <h3 class="font-medium">{{ versionTitle(picked) }}</h3>
      <span class="text-sm text-muted">{{ versionTime(picked.uploadedAt) }}</span>
    </div>

    <p class="text-sm break-words text-muted">
      {{ picked.note || 'No change note.' }}
    </p>

    <div class="flex items-center justify-between gap-3 text-xs text-muted">
      <span class="min-w-0 truncate">{{ picked.uploadedBy || 'Unknown' }}</span>
      <!-- A version has no review state of its own: the chip is the media's. -->
      <span
        v-if="picked.current"
        class="shrink-0 rounded-full px-2.5 py-1 font-medium text-white"
        :class="tone"
      >
        {{ mediaStatusLabel(status) }}
      </span>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <button
        type="button"
        :disabled="!canCompare"
        class="h-9 cursor-pointer rounded-lg border border-border-strong text-sm hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40"
        @click="emit('compare', picked.version)"
      >
        Compare
      </button>
      <button
        type="button"
        class="h-9 cursor-pointer rounded-lg border border-border-strong text-sm hover:bg-raised"
        :aria-expanded="details"
        @click="details = !details"
      >
        Details
      </button>
    </div>

    <dl v-if="details" class="space-y-1 text-xs" data-test="version-details">
      <div class="flex justify-between gap-4">
        <dt class="text-muted">File</dt>
        <dd class="min-w-0 truncate">{{ picked.filename }}</dd>
      </div>
      <div class="flex justify-between gap-4">
        <dt class="text-muted">Size</dt>
        <dd>{{ picked.sizeBytes ? formatBytes(picked.sizeBytes) : '—' }}</dd>
      </div>
    </dl>

    <div class="flex items-center justify-between text-sm">
      <button
        type="button"
        :disabled="index <= 0"
        class="flex cursor-pointer items-center gap-1 hover:text-white disabled:cursor-default disabled:text-muted/50"
        @click="step(-1)"
      >
        <IconChevronLeft aria-hidden="true" /> Back
      </button>
      <span>{{ index + 1 }} / {{ sorted.length }}</span>
      <button
        type="button"
        :disabled="index >= sorted.length - 1"
        class="flex cursor-pointer items-center gap-1 hover:text-white disabled:cursor-default disabled:text-muted/50"
        @click="step(1)"
      >
        Next <IconChevronRight aria-hidden="true" />
      </button>
    </div>

    <ol class="relative flex justify-between pt-2" aria-label="Versions">
      <span class="absolute inset-x-6 top-[1.05rem] h-px bg-border-strong" aria-hidden="true" />
      <li v-for="(v, i) in sorted" :key="v.version" class="relative z-10 flex-1">
        <button
          type="button"
          class="flex w-full cursor-pointer flex-col items-center gap-2 text-xs"
          :class="i === index ? 'text-white' : 'text-muted'"
          :aria-current="i === index"
          @click="index = i"
        >
          <span
            class="size-3 rounded-full"
            :class="i === index ? 'bg-primary' : 'bg-border-strong'"
          />
          {{ versionTick(v) }}
        </button>
      </li>
    </ol>
  </div>
</template>