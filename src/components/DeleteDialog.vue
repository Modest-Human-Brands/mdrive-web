<script setup lang="ts">
import { computed } from 'vue'
import { deleteWarning, fileCount } from '@/domain/media'

const props = defineProps<{
  open: boolean
  /** The file's name when one file is deleted */
  filename?: string
  count: number
  busy?: boolean
  error?: string | null
  /** A card over the viewer's stage (like the reject card) instead of a window over the page */
  floating?: boolean
}>()
const emit = defineEmits<{ close: []; confirm: [] }>()

const title = computed(() =>
  props.count === 1 && props.filename
    ? `Delete ${props.filename}`
    : `Delete ${fileCount(props.count)}`,
)
</script>

<template>
  <Teleport to="body" :disabled="floating">
    <div
      v-if="open"
      :class="
        floating
          ? 'pointer-events-none absolute inset-x-4 bottom-20 z-10 flex justify-center'
          : 'fixed inset-0 z-50 grid place-items-center bg-black/70 p-4'
      "
      role="dialog"
      aria-labelledby="delete-title"
      @keydown.esc.stop="emit('close')"
    >
      <form
        class="w-full max-w-[26.25rem] space-y-3 rounded-2xl border border-border-strong bg-raised p-4 shadow-2xl"
        :class="{ 'pointer-events-auto': floating }"
        @submit.prevent="!busy && emit('confirm')"
      >
        <h2 id="delete-title" class="text-sm font-medium break-words">{{ title }}</h2>
        <p class="text-sm text-muted">{{ deleteWarning(count) }}</p>
        <p v-if="error" class="text-xs text-danger" role="alert">{{ error }}</p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="cursor-pointer px-4 py-2 text-sm text-muted hover:text-white"
            @click="emit('close')"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="busy"
            class="cursor-pointer rounded-lg bg-danger-strong px-6 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {{ busy ? 'Deleting…' : 'Delete' }}
          </button>
        </div>
      </form>
    </div>
  </Teleport>
</template>