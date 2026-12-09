<script setup lang="ts">
import '@videojs/html/video/player'
import '@videojs/html/media/dash-video'
import '@videojs/html/ui/container'
import '@videojs/html/ui/controls'
import '@videojs/html/ui/controls-backdrop'
import '@videojs/html/ui/controls-content'
import '@videojs/html/ui/controls-group'
import '@videojs/html/ui/play-button'
import '@videojs/html/ui/mute-button'
import '@videojs/html/ui/volume-slider'
import '@videojs/html/ui/time-slider'
import '@videojs/html/ui/time-slider-markers'
import '@videojs/html/ui/slider-track'
import '@videojs/html/ui/slider-buffer'
import '@videojs/html/ui/slider-fill'
import '@videojs/html/ui/slider-thumb'
import '@videojs/html/ui/slider-preview'
import '@videojs/html/ui/slider-value'
import '@videojs/html/ui/time'
import '@videojs/html/ui/fullscreen-button'
import '@videojs/html/ui/pip-button'
import '@videojs/html/ui/buffering-indicator'
import '@videojs/html/ui/gesture'
import '@videojs/html/ui/hotkey'
import '@videojs/html/ui/status-announcer'
import '@videojs/html/ui/menu'
import '@videojs/html/ui/menu-content'
import '@videojs/html/ui/menu-item'
import '@videojs/html/ui/menu-radio-group'
import '@videojs/html/ui/menu-radio-item'
import '@videojs/html/ui/menu-item-indicator'
import '@videojs/html/ui/playback-rate-radio-group'
import '@videojs/html/ui/quality-radio-group'
import { defineTextTrack } from '@videojs/html'
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import IconPlay from '~icons/lucide/play'
import IconPause from '~icons/lucide/pause'
import IconReplay from '~icons/lucide/rotate-ccw'
import IconVolumeHigh from '~icons/lucide/volume-2'
import IconVolumeLow from '~icons/lucide/volume-1'
import IconVolumeOff from '~icons/lucide/volume-x'
import IconSettings from '~icons/lucide/settings'
import IconPip from '~icons/lucide/picture-in-picture-2'
import IconEnter from '~icons/lucide/maximize'
import IconExit from '~icons/lucide/minimize'
import IconChevronRight from '~icons/lucide/chevron-right'
import IconChevronLeft from '~icons/lucide/chevron-left'
import IconGauge from '~icons/lucide/gauge'
import IconSparkles from '~icons/lucide/sparkles'

/** A moment on the player's own seek bar (a comment), in seconds. */
export interface PlayerMark {
  id: string
  at: number
  label?: string
}

/**
 * The app's video player: Video.js 10 state and behaviour under our own controls (a YouTube-style bar:
 * thin seek bar on top, play / volume / time on the left, settings / picture-in-picture / fullscreen on the right).
 * It is self-contained and reusable: put a `<video>` or `<dash-video>` in the default slot and it works.
 *
 * - `aspect`: width / height of the frame before fullscreen (default 16:9).
 * - `marks`: moments drawn on the seek bar through Video.js's time-slider markers (cues of an app-added track);
 *   a press on the bar close to a mark is reported as `mark`, besides the normal seek.
 *
 * Keys: space/k play, m mute, f fullscreen, arrows seek 5 s, double-click the sides to seek 10 s.
 * Colours and sizes come from CSS variables, see `video-player.css`.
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
const sliderEl = ref<HTMLElement>()
const uid = useId()
const settingsId = `mdp-settings-${uid}`
const speedId = `mdp-speed-${uid}`
const qualityId = `mdp-quality-${uid}`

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

let slider: HTMLElement | undefined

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
  await customElements.whenDefined('media-time-slider')
  slider = sliderEl.value
  slider?.addEventListener('pointerup', onSliderPress, true)
  syncCues()
})

watch(() => props.marks, syncCues, { deep: true })

onBeforeUnmount(() => {
  slider?.removeEventListener('pointerup', onSliderPress, true)
  handle?.remove()
})
</script>

<template>
  <video-player ref="player">
    <media-container class="mdp" :style="{ '--mdp-aspect': aspect }">
      <slot />

      <media-buffering-indicator class="mdp-buffering"
        ><span class="mdp-spinner"
      /></media-buffering-indicator>

      <media-controls class="mdp-controls">
        <media-controls-backdrop class="mdp-backdrop" />
        <media-controls-content class="mdp-bar">
          <media-time-slider ref="sliderEl" class="mdp-seek" aria-label="Seek">
            <media-slider-track class="mdp-track">
              <media-slider-buffer class="mdp-buffer" />
              <media-slider-fill class="mdp-fill" />
            </media-slider-track>
            <media-time-slider-markers kind="metadata" label="comments" class="mdp-marks" />
            <media-slider-thumb class="mdp-thumb" />
            <media-slider-preview class="mdp-preview">
              <media-slider-value type="pointer" />
            </media-slider-preview>
          </media-time-slider>

          <media-controls-group class="mdp-row" aria-label="Playback controls">
            <media-play-button class="mdp-btn" aria-label="Play or pause">
              <IconPlay class="mdp-on-paused" />
              <IconPause class="mdp-on-playing" />
              <IconReplay class="mdp-on-ended" />
            </media-play-button>

            <div class="mdp-volume">
              <media-mute-button class="mdp-btn" aria-label="Mute or unmute">
                <IconVolumeOff class="mdp-vol-off" />
                <IconVolumeLow class="mdp-vol-low" />
                <IconVolumeHigh class="mdp-vol-high" />
              </media-mute-button>
              <media-volume-slider class="mdp-volume-slider" aria-label="Volume">
                <media-slider-track class="mdp-track">
                  <media-slider-fill class="mdp-fill" />
                </media-slider-track>
                <media-slider-thumb class="mdp-thumb" />
              </media-volume-slider>
            </div>

            <span class="mdp-time">
              <media-time type="current" /> <span class="mdp-time-sep">/</span>
              <media-time type="duration" />
            </span>

            <span class="mdp-spacer" />

            <button type="button" class="mdp-btn" :commandfor="settingsId" aria-label="Settings">
              <IconSettings />
            </button>
            <media-pip-button class="mdp-btn" aria-label="Picture in picture">
              <IconPip />
            </media-pip-button>
            <media-fullscreen-button class="mdp-btn" aria-label="Fullscreen">
              <IconEnter class="mdp-on-windowed" />
              <IconExit class="mdp-on-fullscreen" />
            </media-fullscreen-button>
          </media-controls-group>
        </media-controls-content>
      </media-controls>

      <media-menu :id="settingsId" class="mdp-menu" side="top" align="end">
        <media-menu-content class="mdp-menu-content">
          <media-menu-item class="mdp-menu-item" :commandfor="speedId">
            <IconGauge /> <span class="mdp-menu-grow">Playback speed</span>
            <span data-part="hint" class="mdp-hint" /> <IconChevronRight />
          </media-menu-item>
          <media-menu-item class="mdp-menu-item" :commandfor="qualityId">
            <IconSparkles /> <span class="mdp-menu-grow">Quality</span>
            <span data-part="hint" class="mdp-hint" /> <IconChevronRight />
          </media-menu-item>
        </media-menu-content>

        <media-menu-content :id="speedId" class="mdp-menu-content">
          <media-menu-item class="mdp-menu-item mdp-menu-back">
            <IconChevronLeft /> Playback speed
          </media-menu-item>
          <media-playback-rate-radio-group class="mdp-radios" />
        </media-menu-content>

        <media-menu-content :id="qualityId" class="mdp-menu-content">
          <media-menu-item class="mdp-menu-item mdp-menu-back">
            <IconChevronLeft /> Quality
          </media-menu-item>
          <media-quality-radio-group class="mdp-radios" />
        </media-menu-content>
      </media-menu>

      <media-gesture type="tap" action="togglePaused" pointer="mouse" region="center" />
      <media-gesture type="doubletap" action="seekStep" value="-10" region="left" />
      <media-gesture type="doubletap" action="toggleFullscreen" region="center" />
      <media-gesture type="doubletap" action="seekStep" value="10" region="right" />
      <media-hotkey keys="Space" action="togglePaused" />
      <media-hotkey keys="k" action="togglePaused" />
      <media-hotkey keys="m" action="toggleMuted" />
      <media-hotkey keys="f" action="toggleFullscreen" />
      <media-hotkey keys="ArrowLeft" action="seekStep" value="-5" />
      <media-hotkey keys="ArrowRight" action="seekStep" value="5" />
      <media-status-announcer />
    </media-container>
  </video-player>
</template>

<style src="./video-player.css"></style>