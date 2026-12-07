<script setup lang="ts">
import { useRouter } from 'vue-router'
import ConnectCard from '@/components/ConnectCard.vue'

const router = useRouter()
</script>

<template>
  <ConnectCard @saved="router.push({ name: 'setup-storage' })" />
</template>