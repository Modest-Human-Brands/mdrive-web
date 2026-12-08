<script setup lang="ts">
import { useRouter } from 'vue-router'
import ConnectCard from '@/components/ConnectCard.vue'

const router = useRouter()

/** A full load, so no store keeps data from the organization used before. */
function open() {
  window.location.assign(router.resolve({ name: 'projects' }).href)
}
</script>

<template>
  <ConnectCard @saved="open" />
</template>