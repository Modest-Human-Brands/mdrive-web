<script setup lang="ts">
import BrandMark from '@/components/ui/BrandMark.vue'
import { useRouter } from 'vue-router'
import { WIZARD_STEPS } from '@/domain/migration'
import { useSetupStore } from '@/stores/setup'

/** step 1 to 3 lights that part of the progress bar; 0 hides the bar and Cancel. */
defineProps<{ step: 0 | 1 | 2 | 3; title: string; lead?: string }>()
const router = useRouter()
const setup = useSetupStore()

/** Leaving the move skips it: setup counts as done (so `/` opens projects), but nothing claims it was moved. */
function cancel() {
  setup.complete()
  void router.push({ name: 'projects' })
}
</script>

<template>
  <div class="min-h-screen lg:grid lg:grid-cols-[minmax(0,36rem)_1fr] lg:gap-x-24 lg:px-11">
    <div class="flex min-h-screen flex-col px-4 py-9 lg:px-0">
      <header class="flex items-center justify-between">
        <BrandMark />
        <button
          v-if="step > 0"
          type="button"
          class="cursor-pointer text-sm text-muted hover:text-white"
          @click="cancel"
        >
          Cancel
        </button>
      </header>

      <ol v-if="step > 0" class="mt-6 grid grid-cols-3 gap-3" aria-label="Progress">
        <li
          v-for="(name, i) in WIZARD_STEPS"
          :key="name"
          class="space-y-2 text-xs"
          :aria-current="i + 1 === step ? 'step' : undefined"
        >
          <span class="block h-1 rounded-full" :class="i + 1 <= step ? 'bg-primary' : 'bg-panel'" />
          <span :class="i + 1 === step ? 'text-white' : 'text-muted'">{{ i + 1 }} {{ name }}</span>
        </li>
      </ol>

      <div class="mt-8 flex flex-1 flex-col gap-5">
        <div class="space-y-1">
          <h1 class="text-3xl font-medium">{{ title }}</h1>
          <p v-if="lead" class="text-sm text-muted">{{ lead }}</p>
        </div>
        <slot />
      </div>
    </div>
    <aside v-if="$slots.aside" class="hidden pt-9 lg:block">
      <div class="mx-auto max-w-xl pt-1"><slot name="aside" /></div>
    </aside>
  </div>
</template>