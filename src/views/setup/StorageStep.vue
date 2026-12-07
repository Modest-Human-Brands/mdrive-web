<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import PlanPreviewCard from '@/components/PlanPreviewCard.vue'
import ProviderPicker from '@/components/ProviderPicker.vue'
import SetupShell from '@/components/SetupShell.vue'
import { destinationNote } from '@/domain/migration'
import { useSetupStore } from '@/stores/setup'

const setup = useSetupStore()
const router = useRouter()

const ready = computed(
  () => !!setup.source && !!setup.destination && setup.source !== setup.destination,
)
</script>

<template>
  <SetupShell
    :step="1"
    title="Move your media"
    lead="Choose where your files are now and where they should go."
  >
    <ProviderPicker
      label="From"
      :model-value="setup.source"
      @update:model-value="setup.chooseSource"
    />
    <ProviderPicker v-model="setup.destination" label="To" destination :same-as="setup.source" />

    <div class="mt-auto flex items-center justify-between border-t border-border-strong pt-5">
      <p class="text-xs text-muted">{{ destinationNote(setup.destination) }}</p>
      <button
        type="button"
        :disabled="!ready"
        class="cursor-pointer rounded-lg bg-white px-6 py-2 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:opacity-40"
        @click="router.push({ name: 'setup-scope' })"
      >
        Continue
      </button>
    </div>

    <template #aside>
      <PlanPreviewCard
        v-if="setup.source"
        :source="setup.source"
        :destination="setup.destination"
      />
    </template>
  </SetupShell>
</template>