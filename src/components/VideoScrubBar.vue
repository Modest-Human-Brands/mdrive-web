<script setup lang="ts">
import { computed } from 'vue'
import { formatTimecode, scrubPercent } from '@/domain/comments'
import IconPause from '~icons/lucide/pause'
import IconPlay from '~icons/lucide/play'

const props = defineProps<{
  time: number
  duration: number
  playing: boolean
  /** Seconds of the comments that have a timecode */
  marks: number[]
}>()
const emit = defineEmits<{ toggle: []; seek: [seconds: number] }>()

const played = computed(() => scrubPercent(props.time, props.duration))
const label = computed(
  () => `${props.marks.length} timecoded ${props.marks.length === 1 ? 'pin' : 'pins'}`,
)

function onInput(e: Event) {
  emit('seek', Number((e.target as HTMLInputElement).value))
}
</script>

<template>
  <div class="space-y-2 px-6 pt-2 pb-3" data-test="scrub-bar">
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-white hover:bg-white/10"
        :aria-label="playing ? 'Pause' : 'Play'"
        @click="emit('toggle')"
      >
        <component :is="playing ? IconPause : IconPlay" aria-hidden="true" />
      </button>
      <div class="relative h-5 flex-1">
        <span class="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded bg-white/15" />
        <span
          class="absolute top-1/2 left-0 h-0.5 -translate-y-1/2 rounded bg-white"
          :style="{ width: `${played}%` }"
        />
        <span
          v-for="(mark, i) in marks"
          :key="`${mark}-${i}`"
          class="pointer-events-none absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary"
          :style="{ left: `${scrubPercent(mark, duration)}%` }"
          data-test="scrub-mark"
        />
        <input
          type="range"
          min="0"
          :max="duration || 0"
          step="0.1"
          :value="time"
          :disabled="!duration"
          aria-label="Seek"
          class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          @input="onInput"
        />
        <span
          class="pointer-events-none absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
          :style="{ left: `${played}%` }"
        />
      </div>
    </div>
    <div class="flex items-center justify-between pl-11 text-xs text-muted">
      <span data-test="timecode">{{ formatTimecode(time) }} / {{ formatTimecode(duration) }}</span>
      <span class="flex items-center gap-1.5"
        ><span class="size-2 rounded-full bg-muted" aria-hidden="true" />{{ label }}</span
      >
    </div>
  </div>
</template>