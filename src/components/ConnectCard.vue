<script setup lang="ts">
import AccessForm from '@/components/AccessForm.vue'

const emit = defineEmits<{ saved: [] }>()
</script>

<template>
  <main class="grid min-h-screen place-items-center bg-canvas p-4">
    <div class="flex w-full max-w-md flex-col gap-5 rounded-2xl bg-raised p-6">
      <div class="flex items-center gap-2 text-sm font-medium text-white">
        <span
          class="grid size-6 place-items-center rounded bg-white text-xs font-bold text-canvas"
          aria-hidden="true"
        >
          M
        </span>
        MDrive
      </div>
      <h1 id="connect-title" class="text-xl font-medium text-white">Connect to MDrive</h1>
      <p class="text-sm text-muted">
        The organization scopes what you see. The API key grants access. Details stay in this
        browser.
      </p>
      <AccessForm @saved="emit('saved')" />
    </div>
  </main>
</template>