<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { isNotionPageId } from '@/domain/access'
import { useAccessStore } from '@/stores/access'
import IconHash from '~icons/lucide/hash'
import IconKey from '~icons/lucide/key-round'
import IconUser from '~icons/lucide/user'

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
  <form class="space-y-1" @submit.prevent="submit">
    <p
      v-if="access.rejection"
      class="mb-3 rounded-md border border-danger/50 p-3 text-sm text-danger"
      role="alert"
    >
      The server rejected these details: {{ access.rejection }}
    </p>
    <p
      v-else-if="failure"
      class="mb-3 rounded-md border border-danger/50 p-3 text-sm text-danger"
      role="alert"
    >
      {{ failure }}
    </p>

    <label class="flex items-center gap-3 border-b border-white/10 py-4">
      <span class="flex w-36 shrink-0 items-center gap-2 text-sm text-muted">
        <IconHash class="opacity-70" aria-hidden="true" /> Organization ID
      </span>
      <input
        v-model="form.organizationId"
        type="text"
        autocomplete="off"
        placeholder="red-cat-pictures-3"
        class="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
      />
    </label>

    <div>
      <label class="flex items-center gap-3 border-b border-white/10 py-4">
        <span class="flex w-36 shrink-0 items-center gap-2 text-sm text-muted">
          <IconUser class="opacity-70" aria-hidden="true" /> User ID
        </span>
        <input
          v-model="form.userId"
          type="text"
          autocomplete="off"
          placeholder="Notion user page id"
          :aria-invalid="userIdInvalid"
          aria-describedby="user-id-hint"
          class="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted aria-invalid:text-danger"
        />
      </label>
      <p
        id="user-id-hint"
        class="pt-1.5 text-xs"
        :class="userIdInvalid ? 'text-danger' : 'text-muted'"
      >
        The id of your page in the Notion User database: 32 characters, dashes optional.
      </p>
    </div>

    <label class="flex items-center gap-3 border-b border-white/10 py-4">
      <span class="flex w-36 shrink-0 items-center gap-2 text-sm text-muted">
        <IconKey class="opacity-70" aria-hidden="true" /> API key
      </span>
      <input
        v-model="form.apiKey"
        type="password"
        autocomplete="off"
        placeholder="x-api-key"
        class="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
      />
    </label>

    <button
      type="submit"
      :disabled="!canSubmit || checking"
      class="mt-5 w-full cursor-pointer rounded-lg bg-white px-6 py-2.5 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:bg-panel disabled:text-muted"
    >
      {{ checking ? 'Checking…' : 'Continue' }}
    </button>
    <button
      v-if="access.isConfigured"
      type="button"
      class="mt-2 w-full cursor-pointer text-center text-sm text-muted hover:text-white"
      @click="disconnect"
    >
      Disconnect
    </button>
  </form>
</template>