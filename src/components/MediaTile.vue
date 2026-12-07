<script setup lang="ts">
import { computed } from 'vue'
import type { MediaItem } from '@/api/projects'
import IconCheck from '~icons/lucide/check'
import IconDownload from '~icons/lucide/file-down'
import {
  canDownload,
  cssAspectRatio,
  formatDuration,
  mediaStatusLabel,
  mediaStatusTone,
} from '@/domain/media'

const props = defineProps<{
  item: MediaItem
  selected?: boolean
  selecting?: boolean
  /** Team can select files in any status; others only released ones */
  selectAny?: boolean
}>()
const emit = defineEmits<{ open: [id: string]; download: [id: string]; toggle: [id: string] }>()

const toneClass = computed(
  () =>
    ({
      warning: 'bg-warning',
      success: 'bg-success',
      danger: 'bg-danger-strong',
      neutral: 'bg-border-strong',
    })[mediaStatusTone(props.item.status)],
)
</script>

<template>
  <article
    class="group relative mb-1 cursor-pointer break-inside-avoid overflow-hidden rounded-lg bg-panel"
    :class="{ 'outline-2 -outline-offset-2 outline-primary': selected }"
  >
    <button
      type="button"
      class="block w-full cursor-pointer text-left"
      :aria-label="`Open ${item.filename}`"
      @click="emit('open', item.id)"
    >
      <div
        class="relative bg-canvas"
        :style="{ aspectRatio: cssAspectRatio(item.metadata.aspectRatio) }"
      >
        <img
          :src="item.url"
          :alt="item.filename"
          loading="lazy"
          class="h-full w-full object-cover"
        />
        <span
          class="absolute top-2 left-2 rounded-full bg-canvas/75 px-2 py-1 text-xs font-medium capitalize"
        >
          {{ item.type }}
        </span>
        <span
          class="absolute top-2 right-2 rounded-full px-2 py-1 text-xs font-medium text-white"
          :class="toneClass"
        >
          {{ mediaStatusLabel(item.status) }}
        </span>
      </div>
      <div class="flex h-16 flex-col justify-center gap-1 pr-12 pl-3">
        <p class="truncate text-sm">{{ item.filename }}</p>
        <p class="flex items-center gap-2 overflow-hidden text-xs font-medium whitespace-nowrap">
          <span v-if="item.uploadedBy" class="truncate text-muted">{{ item.uploadedBy }}</span>
          <span
            v-if="formatDuration(item.durationSec)"
            class="rounded-full bg-canvas/75 px-2 py-0.5"
          >
            {{ formatDuration(item.durationSec) }}
          </span>
          <span v-if="(item.version ?? 1) > 1" class="rounded-full bg-primary px-2 py-0.5">
            v{{ item.version }}
          </span>
        </p>
      </div>
    </button>
    <button
      v-if="selectAny || canDownload(item.status)"
      type="button"
      class="absolute top-11 left-2 grid size-6 cursor-pointer place-items-center rounded-full border"
      :class="[
        selected ? 'border-primary bg-primary text-white' : 'border-white/70 bg-black/50',
        selected || selecting
          ? 'opacity-100'
          : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
      ]"
      :aria-pressed="!!selected"
      :aria-label="`${selected ? 'Deselect' : 'Select'} ${item.filename}`"
      @click="emit('toggle', item.id)"
    >
      <IconCheck v-if="selected" aria-hidden="true" />
    </button>
    <button
      type="button"
      class="absolute right-3 bottom-5 grid size-6 cursor-pointer place-items-center rounded text-2xl text-soft hover:text-white disabled:cursor-not-allowed disabled:opacity-30 [&_*]:[stroke-width:1.5]"
      :disabled="!canDownload(item.status)"
      :title="canDownload(item.status) ? 'Download' : 'Available once released'"
      :aria-label="`Download ${item.filename}`"
      @click="emit('download', item.id)"
    >
      <IconDownload aria-hidden="true" />
    </button>
  </article>
</template>