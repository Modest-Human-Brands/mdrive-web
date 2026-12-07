<script setup lang="ts">
import { onMounted } from 'vue'
import ZipCard from '@/components/ZipCard.vue'
import UploadProgressCard from '@/components/UploadProgressCard.vue'
import { useAccessStore } from '@/stores/access'

const access = useAccessStore()
// After a reload the saved details are used as they are; ask who they belong to.
onMounted(() => {
  if (access.isConfigured && !access.profile) void access.loadProfile()
})
</script>

<template>
  <RouterView />
  <UploadProgressCard />
  <ZipCard />
</template>