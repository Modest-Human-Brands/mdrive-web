<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost'
    type?: 'button' | 'submit'
    to?: RouteLocationRaw
  }>(),
  { variant: 'primary', type: 'button' },
)

const styles = {
  primary: 'bg-white text-canvas hover:bg-soft',
  secondary: 'border border-border-strong bg-raised text-soft hover:text-white',
  ghost: 'text-muted hover:text-white',
} as const
</script>

<template>
  <component
    :is="to ? RouterLink : 'button'"
    :to="to"
    :type="to ? undefined : type"
    class="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40"
    :class="styles[variant]"
  >
    <slot />
  </component>
</template>