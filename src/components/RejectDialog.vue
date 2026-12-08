<script setup lang="ts">
import { Form, useForm } from 'notform'
import { computed, ref, watch } from 'vue'
import { z } from 'zod'
import IconText from '~icons/lucide/text-align-start'

const props = defineProps<{
  open: boolean
  filename: string
  posting?: boolean
  error?: string | null
}>()
const emit = defineEmits<{ close: []; submit: [reason: string] }>()

const form = useForm({
  schema: z.object({ reason: z.string().trim().min(1) }),
  initialValues: { reason: '' },
})
const field = ref<HTMLTextAreaElement>()
watch(field, (el) => el?.focus(), { flush: 'post' })
const canSubmit = computed(() => !!form.values.reason.trim() && !props.posting)

watch(
  () => props.open,
  (open) => {
    if (open) form.reset({ reason: '' })
  },
)

async function submit() {
  if (!canSubmit.value) return
  const checked = await form.validate()
  if (!checked.issues) emit('submit', checked.value.reason)
}
</script>

<template>
  <!-- A card over the stage, so the file stays visible while writing the reason. -->
  <div
    v-if="open"
    class="pointer-events-none absolute inset-x-4 bottom-20 z-10 flex justify-center"
    role="dialog"
    aria-labelledby="reject-title"
    @keydown.esc.stop="emit('close')"
  >
    <Form
      :form="form"
      class="pointer-events-auto w-full max-w-[26.25rem] space-y-3 rounded-2xl border border-border-strong bg-raised p-4 shadow-2xl"
      @submit.prevent="submit"
    >
      <h2 id="reject-title" class="text-sm font-medium break-words">Reject {{ filename }}</h2>
      <label class="flex flex-wrap items-start gap-x-3 gap-y-1 border-b border-white/10 pb-2">
        <span class="flex w-40 items-center gap-2 text-sm text-muted">
          <IconText class="opacity-60" aria-hidden="true" />
          Reason <span class="text-xs">visible to team</span>
        </span>
        <textarea
          ref="field"
          v-model="form.values.reason"
          rows="3"
          placeholder="Why is it rejected?"
          class="min-h-18 min-w-40 flex-1 resize-none rounded bg-transparent text-sm outline-none focus-visible:outline-1 focus-visible:outline-solid focus-visible:outline-border-strong"
        />
      </label>
      <p v-if="error" class="text-xs text-danger" role="alert">{{ error }}</p>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="cursor-pointer px-4 py-2 text-sm text-muted hover:text-white"
          @click="emit('close')"
        >
          Cancel
        </button>
        <button
          type="submit"
          :disabled="!canSubmit"
          class="cursor-pointer rounded-lg bg-danger-strong px-6 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {{ posting ? 'Sending…' : 'Send rejection' }}
        </button>
      </div>
    </Form>
  </div>
</template>