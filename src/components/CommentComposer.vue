<script setup lang="ts">
import { ref, watch } from 'vue'
import IconSend from '~icons/lucide/arrow-up'
import IconComment from '~icons/lucide/message-circle'

/** Single-line "Add a comment" pill, shown at a new pin or above the viewer bar. */
const props = defineProps<{ posting?: boolean }>()
const emit = defineEmits<{ close: []; submit: [] }>()
const text = defineModel<string>({ required: true })

const field = ref<HTMLInputElement>()
watch(field, (el) => el?.focus(), { flush: 'post' })

function send() {
  if (text.value.trim() && !props.posting) emit('submit')
}
</script>

<template>
  <form
    class="flex h-11 w-[18.75rem] max-w-full items-center gap-2 rounded-full border border-border-strong bg-canvas py-1.5 pr-1.5 pl-2 shadow-2xl focus-within:border-info"
    data-test="composer"
    @submit.prevent="send"
    @keydown.esc.stop="emit('close')"
  >
    <span class="grid size-7 shrink-0 place-items-center rounded-full border-2 border-white">
      <IconComment aria-hidden="true" />
    </span>
    <input
      ref="field"
      v-model="text"
      type="text"
      placeholder="Add a comment"
      aria-label="Comment"
      autocomplete="off"
      class="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-muted"
    />
    <button
      type="submit"
      :disabled="posting || !text.trim()"
      class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-white hover:bg-primary-hover disabled:cursor-default disabled:opacity-40"
      aria-label="Send comment"
    >
      <IconSend aria-hidden="true" />
    </button>
  </form>
</template>