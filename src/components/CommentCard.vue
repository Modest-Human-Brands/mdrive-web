<script setup lang="ts">
import type { Comment, CommentReply } from '@/api/comments'
import { timeAgo } from '@/domain/comments'
import CommentAvatar from '@/components/CommentAvatar.vue'

/** One comment as shown in a pin's hover bubble and popover. */
defineProps<{ comment: Comment | CommentReply }>()
</script>

<template>
  <div class="flex items-start gap-2.5">
    <CommentAvatar :name="comment.author.name" />
    <div class="min-w-0 flex-1 space-y-0.5 text-sm">
      <p class="flex items-baseline gap-2">
        <span class="truncate font-medium text-white">{{ comment.author.name }}</span>
        <span class="shrink-0 text-xs text-muted">{{ timeAgo(comment.createdAt) }}</span>
      </p>
      <p class="break-words text-soft">{{ comment.text }}</p>
    </div>
  </div>
</template>