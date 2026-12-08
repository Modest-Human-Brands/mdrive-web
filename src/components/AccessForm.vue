<script setup lang="ts">
import { Form, useForm } from 'notform'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { accessFormSchema } from '@/domain/access'
import {
  fromProfile,
  listOrganizations,
  organizationKey,
  rememberOrganization,
} from '@/domain/organizations'
import { ORGANIZATIONS_KEY, useAccessStore } from '@/stores/access'
import IconHash from '~icons/lucide/hash'
import IconKey from '~icons/lucide/key-round'
import IconUser from '~icons/lucide/user'

const emit = defineEmits<{ saved: [] }>()

const access = useAccessStore()
const route = useRoute()
const router = useRouter()

/** "Add organization" opens this form empty, keeping only the API key, and offers a way back. */
const adding = route.query.add === '1'
const previous = listOrganizations(ORGANIZATIONS_KEY).find(
  (entry) => organizationKey(entry) === route.query.from,
)

const form = useForm({
  schema: accessFormSchema,
  initialValues: {
    organizationId: adding ? '' : access.organizationId,
    userId: adding ? '' : access.userId,
    apiKey: access.apiKey,
  },
})

const fields = [
  {
    key: 'organizationId',
    label: 'Organization ID',
    icon: IconHash,
    placeholder: 'Your organization ID',
    autocomplete: 'organization',
  },
  {
    key: 'userId',
    label: 'Member ID',
    icon: IconUser,
    placeholder: 'Your member ID',
    autocomplete: 'username',
  },
  {
    key: 'apiKey',
    label: 'API key',
    icon: IconKey,
    placeholder: '••••••••••••',
    autocomplete: 'current-password',
    type: 'password',
  },
] as const

type Key = (typeof fields)[number]['key']

/** Continue stays off until all three details are typed. */
const ready = computed(() => fields.every(({ key }) => form.values[key].trim() !== ''))
const errorOf = (key: Key) => form.field(key).errors[0]?.message

// Once a submit showed errors, they follow the typing.
watch(
  () => ({ ...form.values }),
  () => {
    if (form.errors.length) void form.validate()
  },
)

const busy = ref(false)
const failure = ref('')
/** A rejection of saved details (from any screen) shows here too. */
const serverError = computed(() =>
  access.rejection ? `The server rejected these details: ${access.rejection}` : failure.value,
)

/** Saves the details, then asks the API who this is so a wrong key or user shows here. */
async function submit() {
  failure.value = ''
  if (busy.value || (await form.validate()).issues) return
  access.save({ ...form.values })
  busy.value = true
  failure.value = (await access.loadProfile()) ?? ''
  busy.value = false
  if (access.profile)
    rememberOrganization(ORGANIZATIONS_KEY, fromProfile({ ...form.values }, access.profile))
  if (!serverError.value) emit('saved')
}

/** Back to the organization that was in use before "Add organization". */
function cancel() {
  if (previous) access.save(previous)
  window.location.assign(router.resolve({ name: 'projects' }).href)
}

function disconnect() {
  access.clear()
  form.reset({ organizationId: '', userId: '', apiKey: '' })
}
</script>

<template>
  <Form :form="form" class="flex flex-col gap-5" novalidate @submit.prevent="submit">
    <div>
      <div v-for="field in fields" :key="field.key">
        <label class="flex items-center gap-3 border-b border-white/10 py-4">
          <span class="flex w-36 shrink-0 items-center gap-2 text-sm text-muted">
            <component :is="field.icon" class="size-4 opacity-70" aria-hidden="true" />
            {{ field.label }}
          </span>
          <input
            v-model="form.values[field.key]"
            :type="'type' in field ? field.type : 'text'"
            :placeholder="field.placeholder"
            :autocomplete="field.autocomplete"
            autocapitalize="off"
            spellcheck="false"
            :aria-invalid="!!errorOf(field.key)"
            class="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-muted"
          />
        </label>
        <p v-if="errorOf(field.key)" role="alert" class="pt-1.5 text-xs text-danger">
          {{ errorOf(field.key) }}
        </p>
      </div>
    </div>

    <p v-if="serverError" role="alert" class="text-sm text-danger">{{ serverError }}</p>

    <button
      type="submit"
      :disabled="busy || !ready"
      class="h-10 w-full cursor-pointer rounded-lg bg-white text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:bg-panel disabled:text-muted"
    >
      {{ busy ? 'Checking…' : 'Continue' }}
    </button>
    <button
      v-if="adding && previous"
      type="button"
      class="-mt-3 w-full cursor-pointer text-center text-sm text-muted hover:text-white"
      @click="cancel"
    >
      Cancel
    </button>
    <button
      v-else-if="access.isConfigured"
      type="button"
      class="-mt-3 w-full cursor-pointer text-center text-sm text-muted hover:text-white"
      @click="disconnect"
    >
      Disconnect
    </button>
  </Form>
</template>