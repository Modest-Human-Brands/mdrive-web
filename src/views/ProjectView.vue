<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MediaViewer from '@/components/MediaViewer.vue'
import AppHeader from '@/components/AppHeader.vue'
import MediaTile from '@/components/MediaTile.vue'
import UploadDialog from '@/components/UploadDialog.vue'
import { projectsApi } from '@/api/projects'
import { useProjectMedia } from '@/composables/useProjectMedia'
import ReviewDialog from '@/components/ReviewDialog.vue'
import IconChevronLeft from '~icons/lucide/chevron-left'
import IconArrowUpDown from '~icons/lucide/arrow-up-down'
import IconFilter from '~icons/lucide/list-filter'
import IconSearch from '~icons/lucide/search'
import type { MediaType } from '@/api/projects'
import SelectionBar from '@/components/SelectionBar.vue'
import {
  REVIEW_TABS,
  canDownload,
  filterMedia,
  formatProjectLine,
  reviewTotals,
  toggleId,
  type ReviewStatus,
} from '@/domain/media'

const route = useRoute()
const router = useRouter()
const projectId = computed(() => String(route.params.projectId))
const openMediaId = computed(() =>
  typeof route.query.media === 'string' ? route.query.media : undefined,
)

function openMedia(id: string | undefined) {
  const query = { ...route.query }
  if (id) query.media = id
  else delete query.media
  void router.push({ query })
}
const {
  project,
  items,
  loading,
  error,
  actionError,
  status,
  sort,
  counts,
  hasMore,
  load,
  refresh,
  loadMore,
  setStatus,
  download,
  ensureLoaded,
} = useProjectMedia(projectId)

/** Search and type filter work on the media loaded so far. */
const header = ref<InstanceType<typeof AppHeader>>()
const search = ref('')
const typeFilter = ref<MediaType | ''>('')
const filtering = computed(() => !!search.value.trim() || !!typeFilter.value)
const visibleItems = computed(() =>
  filterMedia(items.value, search.value, typeFilter.value || undefined),
)
const TYPE_OPTIONS = [
  { value: '', label: 'All types' },
  { value: 'photo', label: 'Photos' },
  { value: 'video', label: 'Videos' },
  { value: 'audio', label: 'Audio' },
] as const

const selected = ref<string[]>([])
/** Only released media can be selected, and only while it is shown. */
const selectedIds = computed(() =>
  selected.value.filter((id) =>
    visibleItems.value.some((i) => i.id === id && canDownload(i.status)),
  ),
)

async function downloadSelected() {
  await download(selectedIds.value)
  selected.value = []
}

const reviewOpen = ref(false)
const notice = ref<string | null>(null)
const totals = computed(() =>
  project.value
    ? reviewTotals(project.value.mediaSummary)
    : { approved: 0, rejected: 0, pending: 0 },
)

/** Decisions are saved per file already; this sends the note and checks nothing is pending. */
async function submitReview(note: string) {
  reviewOpen.value = false
  notice.value = null
  try {
    await projectsApi.submitReview(projectId.value, note)
    notice.value = 'Review sent to the team.'
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not submit the review.'
  }
}

onMounted(async () => {
  await load()
  if (openMediaId.value) await ensureLoaded(openMediaId.value)
})

const uploadOpen = ref(false)

function toggleTab(next: ReviewStatus) {
  status.value = status.value === next ? undefined : next
}
</script>

<template>
  <div class="min-h-screen">
    <AppHeader ref="header" v-model:search="search" search-placeholder="Search media" />

    <main class="space-y-5 px-6 pb-12">
      <div>
        <RouterLink
          to="/projects"
          class="inline-flex items-center gap-1 text-sm text-muted hover:text-white"
        >
          <IconChevronLeft aria-hidden="true" /> Projects
        </RouterLink>
        <h1 class="text-2xl font-semibold">{{ project?.name ?? '…' }}</h1>
        <p v-if="project" class="text-xs text-muted">
          {{ formatProjectLine(project.mediaSummary) }}
        </p>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2" role="tablist">
          <button
            v-for="tab in REVIEW_TABS"
            :key="tab.status"
            type="button"
            role="tab"
            :aria-selected="status === tab.status"
            class="cursor-pointer rounded-full px-3 py-1 text-xs font-medium"
            :class="
              status === tab.status
                ? 'bg-primary text-white'
                : 'bg-panel text-soft hover:text-white'
            "
            @click="toggleTab(tab.status)"
          >
            {{ tab.label }}<template v-if="counts"> ({{ counts[tab.status] }})</template>
          </button>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="flex h-9 cursor-pointer items-center gap-2 pr-4 pl-3 text-sm font-medium text-muted hover:text-white"
            @click="sort = sort === 'date_desc' ? 'date_asc' : 'date_desc'"
          >
            <IconArrowUpDown aria-hidden="true" />
            {{ sort === 'date_desc' ? 'Newest first' : 'Oldest first' }}
          </button>
          <button
            type="button"
            class="flex h-9 cursor-pointer items-center gap-2 pr-4 pl-3 text-sm font-medium text-muted hover:text-white"
            @click="header?.focusSearch()"
          >
            <IconSearch aria-hidden="true" /> Search
          </button>
          <label
            class="relative flex h-9 items-center gap-2 rounded-lg pr-4 pl-3 text-sm font-medium focus-within:outline-2 focus-within:outline-primary hover:text-white"
            :class="typeFilter ? 'text-white' : 'text-muted'"
          >
            <IconFilter aria-hidden="true" />
            {{ TYPE_OPTIONS.find((o) => o.value === typeFilter && o.value)?.label ?? 'Filter' }}
            <select
              v-model="typeFilter"
              aria-label="Filter by type"
              class="absolute inset-0 cursor-pointer opacity-0 scheme-dark"
            >
              <option v-for="option in TYPE_OPTIONS" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </label>
          <button
            type="button"
            class="h-9 cursor-pointer rounded-lg border border-border-strong bg-raised px-6 text-sm font-medium text-soft hover:text-white"
            @click="reviewOpen = true"
          >
            Submit review
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg bg-white px-4 py-2 text-sm font-medium text-canvas"
            @click="uploadOpen = true"
          >
            + New
          </button>
        </div>
      </div>

      <p
        v-if="actionError"
        class="rounded-md border border-danger/50 p-3 text-sm text-danger"
        role="alert"
      >
        {{ actionError }}
      </p>
      <p
        v-if="notice"
        class="flex items-center justify-between rounded-md border border-border bg-raised p-3 text-sm"
        role="status"
      >
        {{ notice }}
        <button
          type="button"
          class="cursor-pointer text-muted hover:text-white"
          @click="notice = null"
        >
          Dismiss
        </button>
      </p>

      <p v-if="error" class="rounded-md border border-danger/50 p-4 text-sm text-danger">
        {{ error }}
        <button type="button" class="ml-2 cursor-pointer underline" @click="load">Retry</button>
      </p>
      <p v-else-if="loading && !items.length" class="text-sm text-muted">Loading media…</p>
      <p v-else-if="!items.length" class="text-sm text-muted">No media found.</p>
      <p v-else-if="!visibleItems.length" class="text-sm text-muted">No loaded files match.</p>

      <div v-else class="columns-1 gap-1 sm:columns-2 lg:columns-3 xl:columns-4">
        <MediaTile
          v-for="item in visibleItems"
          :key="item.id"
          :item="item"
          :selected="selectedIds.includes(item.id)"
          :selecting="selectedIds.length > 0"
          @toggle="(id) => (selected = toggleId(selected, id))"
          @open="openMedia"
          @download="(id) => download([id])"
        />
      </div>

      <p v-if="filtering && hasMore" class="text-center text-xs text-muted" role="status">
        Searching the {{ items.length }} loaded files. Load more to include the rest.
      </p>

      <div v-if="hasMore && items.length" class="flex justify-center">
        <button
          type="button"
          :disabled="loading"
          class="cursor-pointer rounded-md border border-border px-4 py-2 text-sm hover:bg-raised disabled:opacity-40"
          @click="loadMore"
        >
          {{ loading ? 'Loading…' : 'Load more' }}
        </button>
      </div>
    </main>

    <MediaViewer
      v-if="openMediaId && visibleItems.some((i) => i.id === openMediaId)"
      :items="visibleItems"
      :media-id="openMediaId"
      :project-name="project?.name ?? ''"
      @close="openMedia(undefined)"
      @select="openMedia"
      @decide="setStatus"
      @download="(id) => download([id])"
    />

    <SelectionBar :count="selectedIds.length" @clear="selected = []" @download="downloadSelected" />

    <ReviewDialog
      :open="reviewOpen"
      :totals="totals"
      @close="reviewOpen = false"
      @submit="submitReview"
    />

    <UploadDialog
      :open="uploadOpen"
      :project-id="projectId"
      :project-name="project?.name ?? 'this project'"
      @close="uploadOpen = false"
      @uploaded="refresh"
    />
  </div>
</template>