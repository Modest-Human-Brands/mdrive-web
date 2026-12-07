<script setup lang="ts">
import { ref, watch } from 'vue'
import { todayIso, validateNewProject } from '@/domain/project'
import IconX from '~icons/lucide/x'

const props = defineProps<{ open: boolean; busy: boolean; error: string | null }>()
const emit = defineEmits<{ close: []; create: [name: string, date: string] }>()

const name = ref('')
const date = ref(todayIso())
const problem = ref<string | null>(null)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    name.value = ''
    date.value = todayIso()
    problem.value = null
  },
)

function submit() {
  problem.value = validateNewProject(name.value, date.value)
  if (!problem.value) emit('create', name.value.trim(), date.value)
}

function close() {
  if (!props.busy) emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-project-title"
      @keydown.esc="close"
    >
      <form
        class="w-full max-w-md space-y-5 rounded-2xl border border-border-strong bg-raised p-6 shadow-2xl"
        @submit.prevent="submit"
      >
        <div class="relative space-y-1 text-center">
          <h2 id="new-project-title" class="text-xl font-medium">New project</h2>
          <p class="text-sm text-muted">It starts at Plan. Add media once it exists.</p>
          <button
            type="button"
            class="absolute -top-1 -right-1 cursor-pointer text-muted hover:text-white"
            aria-label="Close"
            @click="close"
          >
            <IconX aria-hidden="true" />
          </button>
        </div>

        <label class="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 py-2">
          <span class="w-28 text-sm text-muted">Name</span>
          <input
            v-model="name"
            type="text"
            maxlength="120"
            autocomplete="off"
            autofocus
            placeholder="Spring shoot"
            class="min-w-44 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <label class="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 py-2">
          <span class="w-28 text-sm text-muted">Date</span>
          <input
            v-model="date"
            type="date"
            class="min-w-44 flex-1 bg-transparent text-sm outline-none scheme-dark"
          />
        </label>

        <p v-if="problem || error" class="text-sm text-danger" role="alert">
          {{ problem || error }}
        </p>

        <div class="flex items-center justify-between pt-1">
          <button
            type="button"
            :disabled="busy"
            class="cursor-pointer rounded-lg border border-border-strong bg-raised px-6 py-2 text-sm font-medium text-soft hover:text-white disabled:opacity-40"
            @click="close"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="busy"
            class="cursor-pointer rounded-lg bg-white px-6 py-2 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:opacity-40"
          >
            {{ busy ? 'Creating…' : 'Create project' }}
          </button>
        </div>
      </form>
    </div>
  </Teleport>
</template>