<script setup lang="ts">
import { initial } from '@/domain/comments'

defineProps<{ name: string }>()
</script>

<template>
  <span
    class="grid size-7 shrink-0 place-items-center rounded-full border-2 border-white bg-canvas text-xs font-medium text-white"
    aria-hidden="true"
  >
    {{ initial(name) }}
  </span>
</template>