<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { analyticsApi, type Analytics, type AnalyticsRange, type Ranked } from '@/api/analytics'
import AppHeader from '@/components/AppHeader.vue'
import { RANGES, barHeights, changeOf, formatNumber, rangeSubtitle } from '@/domain/analytics'
import { useAccessStore } from '@/stores/access'

const access = useAccessStore()
const router = useRouter()

const range = ref<AnalyticsRange>(30)
const data = ref<Analytics | null>(null)
const loading = ref(true)

async function load() {
  loading.value = true
  data.value = await analyticsApi.get(range.value)
  loading.value = false
}

onMounted(async () => {
  if (!access.profile) await access.loadProfile()
  // Analytics is for the team; a client goes back to the projects.
  if (!access.isTeam) return void router.replace({ name: 'projects' })
  await load()
})
watch(range, () => access.isTeam && void load())

const toneClass = { up: 'text-success', down: 'text-danger', flat: 'text-muted' } as const

const lists = (d: Analytics): { title: string; rows: Ranked[]; suffix?: string }[] => [
  { title: 'Top projects', rows: d.topProjects },
  { title: 'Access sources', rows: d.sources },
  { title: 'Devices', rows: d.devices, suffix: '%' },
  { title: 'Countries', rows: d.countries },
]
</script>

<template>
  <div class="min-h-screen">
    <AppHeader />

    <main class="space-y-5 px-6 pb-12">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold">Analytics</h1>
          <p class="text-xs text-muted">{{ rangeSubtitle(range) }}</p>
        </div>
        <div class="flex rounded-lg border border-border p-1" role="tablist">
          <button
            v-for="r in RANGES"
            :key="r.value"
            type="button"
            role="tab"
            :aria-selected="range === r.value"
            class="cursor-pointer rounded-md px-3 py-1 text-sm"
            :class="range === r.value ? 'bg-border text-white' : 'text-muted hover:text-white'"
            @click="range = r.value"
          >
            {{ r.label }}
          </button>
        </div>
      </div>

      <p v-if="!data" class="text-sm text-muted">Loading analytics…</p>

      <template v-else>
        <div class="grid gap-4 md:grid-cols-3">
          <section
            v-for="m in [
              { label: 'Views', metric: data.views, percent: true },
              { label: 'Downloads', metric: data.downloads, percent: true },
              { label: 'Client comments', metric: data.comments, percent: false },
            ]"
            :key="m.label"
            class="rounded-xl border border-border p-5"
            :aria-label="m.label"
          >
            <p class="text-sm text-muted">{{ m.label }}</p>
            <p class="my-1 text-3xl font-medium" data-test="metric">
              {{ formatNumber(m.metric.value) }}
            </p>
            <p class="text-xs" :class="toneClass[changeOf(m.metric, m.percent).tone]">
              {{ changeOf(m.metric, m.percent).text }} vs previous {{ range }} days
            </p>
          </section>
        </div>

        <section class="rounded-xl border border-border p-5" aria-label="Views per day">
          <h2 class="mb-4 text-sm font-medium">Media views per day, all projects</h2>
          <div class="flex h-32 items-end gap-1" data-test="chart">
            <span
              v-for="(h, i) in barHeights(data.viewsPerDay)"
              :key="i"
              class="flex-1 rounded-sm bg-primary"
              :style="{ height: `${h}%` }"
              :title="`${formatNumber(data.viewsPerDay[i]!)} views`"
            />
          </div>
        </section>

        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <section
            v-for="list in lists(data)"
            :key="list.title"
            class="rounded-xl border border-border p-5"
            :aria-label="list.title"
          >
            <h2 class="mb-3 text-sm font-medium">{{ list.title }}</h2>
            <ul class="space-y-2 text-sm">
              <li v-for="row in list.rows" :key="row.label" class="flex justify-between gap-3">
                <span class="min-w-0 truncate text-muted">{{ row.label }}</span>
                <span>{{ formatNumber(row.value) }}{{ list.suffix ?? '' }}</span>
              </li>
            </ul>
          </section>
        </div>

        <p class="text-xs text-muted">Sample figures until the analytics API exists.</p>
      </template>
      <p v-if="loading && data" class="sr-only" role="status">Updating</p>
    </main>
  </div>
</template>