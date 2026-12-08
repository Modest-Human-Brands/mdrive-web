<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MemberAvatar from '@/components/layout/MemberAvatar.vue'
import OrgSwitcher from '@/components/layout/OrgSwitcher.vue'
import BrandMark from '@/components/ui/BrandMark.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { organizationKey, type SavedOrganization } from '@/domain/organizations'
import { ORGANIZATIONS_KEY, useAccessStore } from '@/stores/access'

/** The search field shows only on pages that give it a placeholder. */
defineProps<{ searchPlaceholder?: string }>()
const search = defineModel<string>('search', { default: '' })

const searchInput = ref<HTMLInputElement>()
defineExpose({ focusSearch: () => searchInput.value?.focus() })

const access = useAccessStore()
const router = useRouter()

/** A full load, so every store and cache starts again for the chosen organization. */
function switchTo(entry: SavedOrganization) {
  access.save(entry)
  window.location.assign(router.resolve({ name: 'projects' }).href)
}

function addOrganization() {
  void router.push({ name: 'access', query: { add: '1', from: organizationKey(access) } })
}
</script>

<template>
  <header class="flex flex-wrap items-center justify-between gap-6 px-8 py-4">
    <div class="flex shrink-0 items-center gap-2">
      <RouterLink to="/projects">
        <BrandMark />
      </RouterLink>
      <span class="text-muted" aria-hidden="true">/</span>
      <OrgSwitcher
        :storage-key="ORGANIZATIONS_KEY"
        :current="access"
        :profile="access.profile"
        @switch="switchTo"
        @add="addOrganization"
      />
    </div>
    <div class="order-last flex w-full items-center justify-center sm:order-none sm:w-auto">
      <input
        v-if="searchPlaceholder"
        ref="searchInput"
        v-model="search"
        type="search"
        :placeholder="searchPlaceholder"
        :aria-label="searchPlaceholder"
        class="h-9 w-full rounded-md border border-white/10 bg-white/5 px-3 text-sm outline-none placeholder:text-muted focus:border-primary sm:w-52 md:w-80"
      />
    </div>
    <div class="flex shrink-0 items-center gap-3">
      <template v-if="access.isTeam">
        <UiButton variant="secondary" to="/analytics">Analytics</UiButton>
        <UiButton :to="{ name: 'projects', query: { new: '1' } }">New collection</UiButton>
      </template>
      <MemberAvatar :name="access.profile?.member.name" />
    </div>
  </header>
</template>