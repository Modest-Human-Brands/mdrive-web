<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ReleaseRow } from '@/domain/release'
import { fileCount } from '@/domain/media'

const props = defineProps<{ open: boolean; rows: ReleaseRow[]; busy: boolean }>()
const emit = defineEmits<{ close: []; approve: [holdBack: string[]]; view: [mediaId: string] }>()

/** Ids of awaiting files that stay checked, i.e. will be released. */
const checked = ref<string[]>([])

watch(
  () => props.open,
  (open) => {
    if (open) checked.value = props.rows.filter((r) => r.state === 'awaiting').map((r) => r.mediaId)
  },
  { immediate: true },
)

const awaitingRows = computed(() => props.rows.filter((r) => r.state === 'awaiting'))
const releaseCount = computed(() => checked.value.length)
const holdBack = computed(() =>
  awaitingRows.value.filter((r) => !checked.value.includes(r.mediaId)).map((r) => r.mediaId),
)

function toggle(id: string) {
  checked.value = checked.value.includes(id)
    ? checked.value.filter((i) => i !== id)
    : [...checked.value, id]
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-title"
      @keydown.esc="emit('close')"
    >
      <form
        class="w-full max-w-[32rem] space-y-4 rounded-xl border border-border-strong bg-raised p-6 shadow-2xl"
        @submit.prevent="emit('approve', holdBack)"
      >
        <div class="text-center">
          <h2 id="release-title" class="text-lg font-semibold">Review release</h2>
          <p class="mt-1 text-sm text-muted">
            The client approved {{ fileCount(awaitingRows.length) }}. Uncheck any file to hold it
            back.
          </p>
        </div>

        <ul class="max-h-72 space-y-2 overflow-y-auto">
          <li
            v-for="row in rows"
            :key="row.mediaId"
            class="flex items-center gap-3 rounded-lg border border-border-strong px-3 py-3 text-sm"
          >
            <input
              type="checkbox"
              class="size-4 cursor-pointer accent-primary disabled:cursor-not-allowed"
              :checked="checked.includes(row.mediaId)"
              :disabled="row.state === 'held'"
              :aria-label="`Release ${row.filename}`"
              @change="toggle(row.mediaId)"
            />
            <span class="min-w-0 flex-1 truncate">{{ row.filename }}</span>
            <span
              class="rounded-full px-2.5 py-1 text-xs font-medium text-white"
              :class="row.state === 'held' ? 'bg-danger-strong' : 'bg-warning'"
            >
              {{ row.state === 'held' ? 'Held back' : 'Awaiting' }}
            </span>
            <button
              type="button"
              class="cursor-pointer px-2 text-muted hover:text-white"
              @click="emit('view', row.mediaId)"
            >
              View
            </button>
          </li>
        </ul>

        <div class="flex items-center justify-between gap-2 border-t border-white/10 pt-4">
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-border-strong px-4 py-2 text-sm text-soft hover:text-white"
            @click="emit('close')"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="busy || releaseCount === 0"
            class="cursor-pointer rounded-lg bg-white px-6 py-2 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:opacity-40"
          >
            Approve release ({{ releaseCount }})
          </button>
        </div>
      </form>
    </div>
  </Teleport>
</template>