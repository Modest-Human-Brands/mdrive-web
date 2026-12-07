<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ApiError } from '@/api/http'
import { projectsApi, type ProjectSummary } from '@/api/projects'
import { fileCount } from '@/domain/media'
import { formatMediaCount } from '@/domain/project'

const props = defineProps<{
  open: boolean
  count: number
  /** The project the files are in now; it is not offered */
  currentProjectId: string
  busy?: boolean
  error?: string | null
}>()
const emit = defineEmits<{ close: []; move: [targetProjectId: string] }>()

const projects = ref<ProjectSummary[]>([])
const loading = ref(false)
const loadError = ref<string | null>(null)
const query = ref('')
const chosen = ref<string | null>(null)

watch(
  () => props.open,
  async (open) => {
    if (!open) return
    query.value = ''
    chosen.value = null
    loading.value = true
    loadError.value = null
    try {
      projects.value = (await projectsApi.list({ limit: 100 })).data
    } catch (e) {
      loadError.value = e instanceof ApiError ? e.message : 'Could not load the projects.'
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)

const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  return projects.value.filter(
    (p) => p.id !== props.currentProjectId && (!q || p.title.toLowerCase().includes(q)),
  )
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-title"
      @keydown.esc="emit('close')"
    >
      <form
        class="w-full max-w-[28.75rem] space-y-4 rounded-2xl border border-border-strong bg-raised p-5 shadow-2xl"
        @submit.prevent="chosen && !busy && emit('move', chosen)"
      >
        <div class="space-y-1">
          <h2 id="move-title" class="text-base font-medium">
            Move {{ fileCount(count) }} to another project
          </h2>
          <p class="text-xs text-muted">
            Versions and comments move with the files. Review and release status is kept.
          </p>
        </div>

        <input
          v-model="query"
          type="search"
          placeholder="Search projects"
          aria-label="Search projects"
          class="h-10 w-full rounded-lg border border-border bg-transparent px-3 text-sm outline-none placeholder:text-muted focus-visible:border-border-strong"
        />

        <p v-if="loadError" class="text-xs text-danger" role="alert">{{ loadError }}</p>
        <p v-else-if="loading" class="text-sm text-muted">Loading projects…</p>
        <p v-else-if="!shown.length" class="text-sm text-muted">No other projects found.</p>
        <ul
          v-else
          class="max-h-64 space-y-1 overflow-y-auto"
          role="radiogroup"
          aria-label="Project"
        >
          <li v-for="project in shown" :key="project.id">
            <label
              class="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm"
              :class="
                chosen === project.id
                  ? 'border-primary bg-primary/15'
                  : 'border-transparent hover:bg-panel'
              "
            >
              <input
                v-model="chosen"
                type="radio"
                name="target"
                :value="project.id"
                class="sr-only"
              />
              <span class="flex-1 truncate">{{ project.title }}</span>
              <span class="text-xs text-muted">{{ formatMediaCount(project.mediaCount) }}</span>
              <span
                class="size-4 rounded-full border"
                :class="chosen === project.id ? 'border-primary bg-primary' : 'border-border'"
                aria-hidden="true"
              />
            </label>
          </li>
        </ul>

        <p v-if="error" class="text-xs text-danger" role="alert">{{ error }}</p>
        <div class="flex items-center justify-end gap-2">
          <button
            type="button"
            class="cursor-pointer px-4 py-2 text-sm text-muted hover:text-white"
            @click="emit('close')"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="!chosen || busy"
            class="cursor-pointer rounded-lg bg-white px-6 py-2 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:opacity-40"
          >
            {{ busy ? 'Moving…' : `Move ${fileCount(count)}` }}
          </button>
        </div>
      </form>
    </div>
  </Teleport>
</template>