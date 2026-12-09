<script setup lang="ts">
import '@videojs/html/video/player'
import '@videojs/html/video/skin'
import '@videojs/html/ui/time-slider-markers'
import '@videojs/html/media/dash-video'
import { defineTextTrack } from '@videojs/html'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

/** A moment on the player's own seek bar (a comment), in seconds. */
export interface PlayerMark {
  id: string
  at: number
  label?: string
}

/**
 * Video.js 10 with its default skin, in the app's colours. The slot takes the <video> or the <dash-video>.
 * `marks` are drawn on the skin's own seek bar through Video.js's time-slider markers (cues of an app-added track);
 * a press on the bar close to a mark is reported as `mark`, besides the normal seek.
 */
const props = withDefaults(defineProps<{ aspect?: number; marks?: PlayerMark[] }>(), {
  aspect: 16 / 9,
  marks: () => [],
})
const emit = defineEmits<{ mark: [id: string] }>()

/** The part of the Video.js player store used here. */
interface PlayerStore {
  addTextTrack: (
    track: unknown,
    content: { cues: { startTime: number; value: { id: string } }[] },
  ) => { remove: () => void }
  state?: { duration?: number }
}
const player = ref<HTMLElement & { store?: PlayerStore }>()
const skin = ref<HTMLElement>()

const track = defineTextTrack<{ id: string }>({ kind: 'metadata', label: 'comments' })
let handle: { remove: () => void } | undefined

function syncCues() {
  const store = player.value?.store
  if (!store) return
  handle?.remove()
  handle = props.marks.length
    ? store.addTextTrack(track, {
        cues: props.marks.map((m) => ({ startTime: m.at, value: { id: m.id } })),
      })
    : undefined
}

const MARK_CSS = `
  media-time-slider-markers { position: absolute; inset: 0; pointer-events: none; }
  media-time-slider-markers > .mdrive-mark {
    position: absolute; top: 50%; left: var(--media-slider-marker-start);
    width: 0.625rem; height: 0.625rem; border-radius: 9999px; transform: translate(-50%, -50%);
    background: var(--color-primary, #7c3aed); box-shadow: 0 0 0 2px rgb(0 0 0 / 0.55);
  }
  media-time-slider-markers > .mdrive-mark[data-active] { transform: translate(-50%, -50%) scale(1.35); }
`

let observer: MutationObserver | undefined
let slider: HTMLElement | undefined

/** Puts the markers into the skin's time slider (the skin renders them in its shadow root, a moment after it is defined). */
function install() {
  const root = skin.value?.shadowRoot
  const found = root?.querySelector<HTMLElement>('media-time-slider')
  if (!root || !found || found === slider) return !!slider
  slider = found

  const style = document.createElement('style')
  style.textContent = MARK_CSS
  root.append(style)

  const markers = document.createElement('media-time-slider-markers')
  markers.setAttribute('kind', 'metadata')
  markers.setAttribute('label', 'comments')
  const dot = document.createElement('template')
  dot.innerHTML = '<div class="mdrive-mark"></div>'
  markers.append(dot)
  found.querySelector('media-slider-thumb')?.before(markers)

  found.addEventListener('pointerup', onSliderPress, true)
  return true
}

/** The mark under a press on the seek bar, if any: the seek still happens, the viewer also opens the comment. */
function onSliderPress(e: PointerEvent) {
  if (!slider || props.marks.length === 0) return
  const rect = slider.getBoundingClientRect()
  const duration = player.value?.store?.state?.duration ?? 0
  if (rect.width <= 0 || !(duration > 0)) return
  const fraction = (e.clientX - rect.left) / rect.width
  const hit = props.marks.find((m) => Math.abs(m.at / duration - fraction) * rect.width <= 8)
  if (hit) emit('mark', hit.id)
}

onMounted(async () => {
  await customElements.whenDefined('video-skin')
  if (!install()) {
    observer = new MutationObserver(() => {
      if (install()) observer?.disconnect()
    })
    if (skin.value?.shadowRoot)
      observer.observe(skin.value.shadowRoot, { childList: true, subtree: true })
  }
  syncCues()
})

watch(() => props.marks, syncCues, { deep: true })

onBeforeUnmount(() => {
  observer?.disconnect()
  slider?.removeEventListener('pointerup', onSliderPress, true)
  handle?.remove()
})
</script>

<template>
  <video-player ref="player">
    <video-skin ref="skin" class="mdrive-player" :style="{ '--player-aspect': aspect }">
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