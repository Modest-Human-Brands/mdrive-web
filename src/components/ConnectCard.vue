<script setup lang="ts">
import AccessForm from '@/components/AccessForm.vue'

const emit = defineEmits<{ saved: [] }>()
</script>

<template>
  <main class="grid min-h-screen place-items-center px-4">
    <div class="w-full max-w-md space-y-5 rounded-2xl bg-raised p-6">
      <div class="flex items-center gap-2 font-medium">
        <span class="grid size-6 place-items-center rounded bg-white text-xs font-bold text-black">
          M
        </span>
        MDrive
      </div>
      <h1 class="text-xl font-medium">Connect to MDrive</h1>
      <p class="text-sm text-muted">
        The organization scopes what you see. The API key grants access. Details stay in this
        browser.
      </p>
      <AccessForm @saved="emit('saved')" />
    </div>
  </main>
</template>