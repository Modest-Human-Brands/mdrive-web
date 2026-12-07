<script setup lang="ts">
import { PROVIDERS, canBeDestination, type ProviderId } from '@/domain/migration'
import IconChevronRight from '~icons/lucide/chevron-right'
import IconCloud from '~icons/lucide/cloud-upload'
import IconMonitor from '~icons/lucide/monitor'

const props = defineProps<{
  label: string
  modelValue: ProviderId | null
  /** Destination list: "This computer" is left out */
  destination?: boolean
  /** A provider that cannot be picked here because it is the source */
  sameAs?: ProviderId | null
}>()
const emit = defineEmits<{ 'update:modelValue': [id: ProviderId] }>()

const options = () => PROVIDERS.filter((p) => !props.destination || canBeDestination(p.id))
</script>

<template>
  <fieldset class="space-y-2">
    <legend class="mb-2 text-xs text-muted">{{ label }}</legend>
    <label
      v-for="p in options()"
      :key="p.id"
      class="flex items-center gap-4 rounded-xl border bg-canvas px-4 py-3"
      :class="[
        modelValue === p.id ? 'border-primary' : 'border-border-strong',
        sameAs === p.id ? 'cursor-not-allowed opacity-40' : 'cursor-pointer hover:bg-raised',
      ]"
    >
      <input
        type="radio"
        class="sr-only"
        :name="label"
        :value="p.id"
        :checked="modelValue === p.id"
        :disabled="sameAs === p.id"
        @change="emit('update:modelValue', p.id)"
      />
      <span class="grid size-10 shrink-0 place-items-center rounded-full bg-panel text-xl">
        <component :is="p.id === 'local' ? IconMonitor : IconCloud" aria-hidden="true" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block text-sm font-medium">{{ p.name }}</span>
        <span class="block text-xs text-muted">{{
          sameAs === p.id ? 'Same as the source' : p.hint
        }}</span>
      </span>
      <IconChevronRight class="shrink-0 text-xl" aria-hidden="true" />
    </label>
  </fieldset>
</template>