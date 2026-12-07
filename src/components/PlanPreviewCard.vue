<script setup lang="ts">
import { computed } from 'vue'
import { migrationApi } from '@/api/migration'
import { formatCount, providerName, type ProviderId } from '@/domain/migration'

const props = defineProps<{ source: ProviderId; destination: ProviderId | null }>()

const preview = computed(() => migrationApi.preview(props.source))
const tag = (id: ProviderId) => ({ r2: 'R2', s3: 'S3', gdrive: 'GD', local: 'PC' })[id]
const title = computed(() =>
  props.destination
    ? `${providerName(props.source)} to ${providerName(props.destination)}`
    : providerName(props.source),
)
</script>

<template>
  <section aria-label="Migration plan" class="space-y-4">
    <h2 class="text-sm font-medium text-muted">Preview · Migration plan</h2>
    <div class="space-y-6 rounded-2xl border border-border-strong bg-raised p-8" data-test="plan">
      <div class="flex items-center gap-4">
        <span class="grid size-14 shrink-0 place-items-center rounded-full bg-panel">
          {{ tag(source)[0] }}
        </span>
        <h3 class="text-xl">{{ title }}</h3>
      </div>
      <div class="flex gap-2">
        <span class="rounded-full bg-panel px-3 py-1 text-xs">{{ tag(source) }}</span>
        <span v-if="destination" class="rounded-full bg-panel px-3 py-1 text-xs">
          {{ tag(destination) }}
        </span>
      </div>
      <dl class="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-border-strong pt-6 text-sm">
        <div>
          <dt class="text-xs text-muted">Projects</dt>
          <dd>{{ preview.projects }}</dd>
        </div>
        <div>
          <dt class="text-xs text-muted">Files</dt>
          <dd>About {{ formatCount(preview.files) }}</dd>
        </div>
        <div>
          <dt class="text-xs text-muted">Size</dt>
          <dd>About {{ preview.sizeGb }} GB</dd>
        </div>
        <div>
          <dt class="text-xs text-muted">Source files</dt>
          <dd>{{ preview.sourceFiles }}</dd>
        </div>
      </dl>
      <div class="grid grid-cols-2 gap-3 text-sm">
        <div class="rounded-xl bg-panel p-4">
          <p class="text-xs text-muted">Estimated time</p>
          <p>{{ preview.estimate }}</p>
        </div>
        <div class="rounded-xl bg-panel p-4">
          <p class="text-xs text-muted">New file names</p>
          <p class="truncate">{{ preview.fileNames }}</p>
        </div>
      </div>
      <p class="text-xs text-muted">Sample figures until the migration API exists.</p>
    </div>
  </section>
</template>