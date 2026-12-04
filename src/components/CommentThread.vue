<script setup lang="ts">
import type { Comment } from '@/api/comments'
import CommentCard from '@/components/CommentCard.vue'
import IconSend from '~icons/lucide/arrow-up'
import IconX from '~icons/lucide/x'

/** Popover for a pinned comment: the thread and a reply field. */
const props = defineProps<{ thread: Comment; posting?: boolean }>()
const emit = defineEmits<{ close: []; submit: [] }>()
const text = defineModel<string>({ required: true })

function send() {
  if (text.value.trim() && !props.posting) emit('submit')
}
</script>

<template>
  <div
    class="w-[21.25rem] max-w-[90vw] cursor-default rounded-2xl border border-border-strong bg-canvas text-left shadow-2xl"
    role="dialog"
    aria-label="Comment"
    data-test="thread"
    @keydown.esc.stop="emit('close')"
  >
    <div class="flex items-center justify-between border-b border-border py-2 pr-2 pl-4">
      <p class="font-medium text-white">Comment</p>
      <button
        type="button"
        class="grid size-8 cursor-pointer place-items-center rounded-full text-soft hover:text-white"
        aria-label="Close comment"
        @click="emit('close')"
      >
        <IconX aria-hidden="true" />
      </button>
    </div>
    <ul class="max-h-60 space-y-3 overflow-y-auto px-4 pt-3 pb-4">
      <li v-for="c in [thread, ...thread.replies]" :key="c.commentId">
        <CommentCard :comment="c" />
      </li>
    </ul>
    <form class="px-4 pb-4" @submit.prevent="send">
      <div
        class="flex h-10 items-center gap-2 rounded-full border-2 border-border-strong py-1 pr-0.5 pl-3.5 focus-within:border-info"
      >
        <input
          v-model="text"
          type="text"
          placeholder="Reply"
          aria-label="Reply in thread"
          autocomplete="off"
          class="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          :disabled="posting || !text.trim()"
          class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-white hover:bg-primary-hover disabled:cursor-default disabled:opacity-40"
          aria-label="Send reply"
        >
          <IconSend aria-hidden="true" />
        </button>
      </div>
    </form>
  </div>
</template>