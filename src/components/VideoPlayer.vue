<script setup lang="ts">
import '@videojs/html/video/player'
import '@videojs/html/video/skin'
import '@videojs/html/media/dash-video'

/** Video.js 10 with its default skin, in the app's colours. The slot takes the <video> or the <dash-video>. */
withDefaults(defineProps<{ aspect?: number }>(), { aspect: 16 / 9 })
</script>

<template>
  <video-player>
    <video-skin class="mdrive-player" :style="{ '--player-aspect': aspect }">
      <slot />
    </video-skin>
  </video-player>
</template>

<style>
video-skin.mdrive-player {
  --media-accent-color: var(--color-primary);
  --media-accent-text-color: #fff;
  --media-font-family: var(--font-sans);
  --media-border-radius: 0.75rem;
  --media-border-color: transparent;
  --media-object-fit: contain;
  --media-controls-before-start: visible;
  display: block;
  width: 100%;
  aspect-ratio: var(--player-aspect);
}

video-skin:not(:defined) {
  visibility: hidden;
}
</style>