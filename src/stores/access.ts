import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { accessApi, type Profile } from '@/api/access'
import { ApiError } from '@/api/http'

const STORAGE_KEY = 'mdrive:access'
/** The organizations this browser has connected to, for the top bar's switcher. */
export const ORGANIZATIONS_KEY = 'mdrive:organizations'

export interface Access {
  organizationId: string
  userId: string
  apiKey: string
}

function load(): Access {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Access>
      return {
        organizationId: parsed.organizationId ?? '',
        userId: parsed.userId ?? '',
        apiKey: parsed.apiKey ?? '',
      }
    }
  } catch {
    // storage unavailable or corrupted: start empty
  }
  return { organizationId: '', userId: '', apiKey: '' }
}

/**
 * The access page asks for: organization id (scope), current user id (identity)
 * and the API key (grants access). They live only in this browser.
 */
export const useAccessStore = defineStore('access', () => {
  const initial = load()
  const organizationId = ref(initial.organizationId)
  const userId = ref(initial.userId)
  const apiKey = ref(initial.apiKey)

  const isConfigured = computed(
    () => !!organizationId.value.trim() && !!userId.value.trim() && !!apiKey.value.trim(),
  )

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          organizationId: organizationId.value,
          userId: userId.value,
          apiKey: apiKey.value,
        }),
      )
    } catch {
      // ignore: values stay in memory for this session
    }
  }

  /** The API's reason for rejecting the saved details; shown on the access page. */
  const rejection = ref('')

  /** Who the API says is signed in; filled by `loadProfile`. */
  const profile = ref<Profile | null>(null)
  const isTeam = computed(() => profile.value?.role === 'team')

  /** Asks the API who this is. Returns the reason on failure, null on success. */
  async function loadProfile(): Promise<string | null> {
    try {
      profile.value = await accessApi.whoAmI()
      return null
    } catch (e) {
      profile.value = null
      return e instanceof ApiError ? e.message : 'Something went wrong. Try again.'
    }
  }

  function save(next: Access) {
    rejection.value = ''
    profile.value = null
    organizationId.value = next.organizationId.trim()
    userId.value = next.userId.trim()
    apiKey.value = next.apiKey.trim()
    persist()
  }

  function clear() {
    organizationId.value = ''
    userId.value = ''
    apiKey.value = ''
    profile.value = null
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  return {
    organizationId,
    userId,
    apiKey,
    isConfigured,
    rejection,
    profile,
    isTeam,
    loadProfile,
    save,
    clear,
  }
})