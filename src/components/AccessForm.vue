<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { isNotionPageId } from '@/domain/access'
import { useAccessStore } from '@/stores/access'

const emit = defineEmits<{ saved: [] }>()

const access = useAccessStore()

const form = reactive({
  organizationId: access.organizationId,
  userId: access.userId,
  apiKey: access.apiKey,
})

const userIdInvalid = computed(() => !!form.userId.trim() && !isNotionPageId(form.userId))

const canSubmit = computed(
  () => !!form.organizationId.trim() && isNotionPageId(form.userId) && !!form.apiKey.trim(),
)

const checking = ref(false)
const failure = ref('')

/** Saves the details, then asks the API who this is so a wrong key or user shows here. */
async function submit() {
  if (!canSubmit.value || checking.value) return
  access.save({ ...form })
  checking.value = true
  failure.value = (await access.loadProfile()) ?? ''
  checking.value = false
  if (!failure.value) emit('saved')
}

function disconnect() {
  access.clear()
  form.organizationId = form.userId = form.apiKey = ''
}
</script>

<template>
  <form class="space-y-5 rounded-xl border border-border bg-raised p-6" @submit.prevent="submit">
    <p
      v-if="access.rejection"
      class="rounded-md border border-danger/50 p-3 text-sm text-danger"
      role="alert"
    >
      The server rejected these details: {{ access.rejection }}
    </p>
    <p
      v-else-if="failure"
      class="rounded-md border border-danger/50 p-3 text-sm text-danger"
      role="alert"
    >
      {{ failure }}
    </p>

    <label class="block space-y-1.5">
      <span class="text-sm">Organization ID</span>
      <input
        v-model="form.organizationId"
        type="text"
        autocomplete="off"
        placeholder="red-cat-pictures-3"
        class="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm outline-none focus:border-primary"
      />
    </label>

    <label class="block space-y-1.5">
      <span class="text-sm">User ID</span>
      <input
        v-model="form.userId"
        type="text"
        autocomplete="off"
        placeholder="Notion user page id"
        :aria-invalid="userIdInvalid"
        aria-describedby="user-id-hint"
        class="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm outline-none focus:border-primary aria-invalid:border-danger"
      />
      <span
        id="user-id-hint"
        class="block text-xs"
        :class="userIdInvalid ? 'text-danger' : 'text-muted'"
      >
        The id of your page in the Notion User database: 32 characters, dashes optional.
      </span>
    </label>

    <label class="block space-y-1.5">
      <span class="text-sm">API key</span>
      <input
        v-model="form.apiKey"
        type="password"
        autocomplete="off"
        placeholder="x-api-key"
        class="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm outline-none focus:border-primary"
      />
    </label>

    <button
      type="submit"
      :disabled="!canSubmit || checking"
      class="w-full cursor-pointer rounded-lg bg-white px-6 py-2 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:opacity-40"
    >
      {{ checking ? 'Checking…' : 'Continue' }}
    </button>
    <button
      v-if="access.isConfigured"
      type="button"
      class="w-full cursor-pointer text-center text-sm text-muted hover:text-white"
      @click="disconnect"
    >
      Disconnect
    </button>
  </form>
</template>