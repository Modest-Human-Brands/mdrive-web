<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { projectsApi } from '@/api/projects'
import NewProjectDialog from '@/components/NewProjectDialog.vue'
import { useAccessStore } from '@/stores/access'
import AppHeader from '@/components/AppHeader.vue'
import ProjectCard from '@/components/ProjectCard.vue'
import { useProjects } from '@/composables/useProjects'
import { STATUS_FILTERS, formatProjectsLine } from '@/domain/project'

const { projects, totals, loading, error, status, search, load } = useProjects()

const access = useAccessStore()
const route = useRoute()
const router = useRouter()
const newOpen = ref(false)
const creating = ref(false)
const createError = ref<string | null>(null)

async function createProject(name: string, date: string) {
  creating.value = true
  createError.value = null
  try {
    const project = await projectsApi.create({ name, date })
    newOpen.value = false
    await router.push({ name: 'project', params: { projectId: project.id } })
  } catch (e) {
    createError.value = e instanceof ApiError ? e.message : 'Could not create the project.'
  } finally {
    creating.value = false
  }
}

/** The header's "New collection" links here with `?new=1`; open the dialog and drop the flag. */
watch(
  () => route.query.new,
  (flag) => {
    if (!flag) return
    if (access.isTeam) {
      createError.value = null
      newOpen.value = true
    }
    void router.replace({ query: { ...route.query, new: undefined } })
  },
  { immediate: true },
)

onMounted(load)
</script>

<template>
  <div class="min-h-screen">
    <AppHeader v-model:search="search" search-placeholder="Search projects" />

    <main class="space-y-5 px-6 pb-12">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold">Projects</h1>
          <p class="text-xs text-muted">{{ formatProjectsLine(totals) }}</p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="flex rounded-lg border border-border p-1" role="tablist">
            <button
              v-for="filter in STATUS_FILTERS"
              :key="filter"
              type="button"
              role="tab"
              :aria-selected="status === filter"
              class="cursor-pointer rounded-md px-3 py-1 text-sm"
              :class="status === filter ? 'bg-border text-white' : 'text-muted hover:text-white'"
              @click="status = filter"
            >
              {{ filter }}
            </button>
          </div>
        </div>
      </div>

      <p v-if="error" class="rounded-md border border-danger/50 p-4 text-sm text-danger">
        {{ error }}
        <button type="button" class="ml-2 cursor-pointer underline" @click="load">Retry</button>
      </p>

      <p v-else-if="loading && !projects.length" class="text-sm text-muted">Loading projects…</p>

      <p v-else-if="!projects.length" class="text-sm text-muted">No projects found.</p>

      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <ProjectCard v-for="project in projects" :key="project.id" :project="project" />
      </div>
    </main>

    <NewProjectDialog
      :open="newOpen"
      :busy="creating"
      :error="createError"
      @close="newOpen = false"
      @create="createProject"
    />
  </div>
</template>