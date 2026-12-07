<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAccessStore } from '@/stores/access'

/** The search field shows only on pages that give it a placeholder. */
defineProps<{ searchPlaceholder?: string }>()
const search = defineModel<string>('search', { default: '' })

const searchInput = ref<HTMLInputElement>()
defineExpose({ focusSearch: () => searchInput.value?.focus() })

const access = useAccessStore()
const router = useRouter()

function changeAccess() {
  void router.push({ name: 'access' })
}
</script>

<template>
  <header class="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
    <RouterLink to="/projects" class="flex items-center gap-2 font-medium">
      <span class="grid size-6 place-items-center rounded bg-white text-xs font-bold text-black">
        M
      </span>
      MDrive
    </RouterLink>
    <div class="order-last flex w-full items-center justify-center gap-6 sm:order-none sm:w-auto">
      <input
        v-if="searchPlaceholder"
        ref="searchInput"
        v-model="search"
        type="search"
        :placeholder="searchPlaceholder"
        :aria-label="searchPlaceholder"
        class="h-9 w-full rounded-lg border border-white/10 bg-white/5 px-3 text-sm outline-none placeholder:text-muted focus:border-primary sm:w-52 md:w-80"
      />
      <nav class="hidden gap-6 text-sm font-medium sm:flex">
        <RouterLink to="/projects" class="text-muted" active-class="text-white!"
          >Projects</RouterLink
        >
        <RouterLink
          v-if="access.isTeam"
          to="/analytics"
          class="text-muted"
          active-class="text-white!"
        >
          Analytics
        </RouterLink>
      </nav>
    </div>
    <button
      type="button"
      class="max-w-40 cursor-pointer truncate rounded-lg border border-border-strong bg-raised px-4 py-2 text-sm text-soft hover:text-white"
      title="Change access details"
      @click="changeAccess"
    >
      {{ access.profile?.user.name || (access.isConfigured ? 'Account' : 'Access') }}
    </button>
  </header>
</template>