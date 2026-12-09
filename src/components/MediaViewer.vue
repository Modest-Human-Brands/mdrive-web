<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { MediaItem } from '@/api/projects'
import type { CommentSpot } from '@/api/comments'
import { useComments } from '@/composables/useComments'
import { useMediaDetail } from '@/composables/useMediaDetail'
import { useRendition } from '@/composables/useRendition'
import {
  anchorStyle,
  formatTimecode,
  initial,
  isArea,
  pinsAt,
  nextZoom,
  scrubPercent,
  seekMarks,
  spotFromDrag,
  timeAgo,
  timelineEntries,
  ZOOM_MAX,
  ZOOM_MIN,
} from '@/domain/comments'
import CommentAvatar from '@/components/CommentAvatar.vue'
import CommentCard from '@/components/CommentCard.vue'
import CommentComposer from '@/components/CommentComposer.vue'
import CommentThread from '@/components/CommentThread.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'
import type { ReviewDecision } from '@/api/media'
import RejectDialog from '@/components/RejectDialog.vue'
import VersionCompare from '@/components/VersionCompare.vue'
import VersionPopover from '@/components/VersionPopover.vue'
import VersionUploadDialog from '@/components/VersionUploadDialog.vue'
import { useVersions } from '@/composables/useVersions'
import { comparePair } from '@/domain/versions'
import IconPlus from '~icons/lucide/plus'
import IconCheck from '~icons/lucide/check'
import IconChevronDown from '~icons/lucide/chevron-down'
import IconExternal from '~icons/lucide/arrow-up-right'
import IconChevronLeft from '~icons/lucide/chevron-left'
import IconChevronRight from '~icons/lucide/chevron-right'
import IconDownload from '~icons/lucide/file-down'
import IconMaximize from '~icons/lucide/maximize'
import IconSettings from '~icons/lucide/settings'
import IconX from '~icons/lucide/x'
import IconLoader from '~icons/lucide/loader-circle'
import IconRefresh from '~icons/lucide/refresh-cw'
import IconMore from '~icons/lucide/ellipsis'
import DeleteDialog from '@/components/DeleteDialog.vue'
import IconComment from '~icons/lucide/message-circle'
import IconZoomIn from '~icons/lucide/zoom-in'
import IconZoomOut from '~icons/lucide/zoom-out'
import {
  canDownload,
  canReview,
  detailRows,
  moreRows,
  mediaStatusLabel,
  mediaStatusTone,
  nextStatus,
  DEFAULT_QUALITY,
  exportOptions,
  type ExportKey,
  videoQualities,
} from '@/domain/media'

const props = defineProps<{
  items: MediaItem[]
  mediaId: string
  projectName: string
  /** Team: the "···" menu with Move and Delete */
  team?: boolean
  /** A delete or move is running */
  busy?: boolean
  /** Why the last delete or move failed */
  actionError?: string | null
}>()
const emit = defineEmits<{
  close: []
  select: [id: string]
  decide: [id: string, status: ReviewDecision]
  download: [id: string]
  /** Photo saved as another format or size */
  export: [id: string, key: Exclude<ExportKey, 'original'>]
  /** A new version finished processing: the list must reload */
  versioned: []
  /** Team asked to delete this file (confirmed in the card) */
  remove: [id: string]
  /** Team asked to move this file; the page shows the project picker */
  move: [id: string]
}>()

const index = computed(() => props.items.findIndex((i) => i.id === props.mediaId))
const current = computed(() => props.items[index.value])
const currentId = computed(() => current.value?.id)

const { comments, loading, posting, error, post } = useComments(currentId)

const zoom = ref(1)
const stage = ref<HTMLElement>()
/** A comment being written: at a new pin, or (from the viewer bar) about the whole file. */
const pending = ref<CommentSpot | null>(null)
/** Comment mode: the picture takes clicks and drags as comments instead of playing or doing nothing. */
const commentMode = ref(false)
/** A drag in progress on the picture (client pixels) and the rect it started in. */
const drag = ref<{
  from: { x: number; y: number }
  to: { x: number; y: number }
  rect: DOMRect
} | null>(null)
const general = ref(false)
const draft = ref('')
/** Pin whose popover is open, and pin under the pointer */
const openId = ref<string | null>(null)
const hoverId = ref<string | null>(null)
const threadDraft = ref('')
/** Thread the panel's reply field answers; the latest one until another is picked */
const selectedId = ref<string | null>(null)
const replyDraft = ref('')
const rejectOpen = ref(false)
const menuOpen = ref(false)
const deleteOpen = ref(false)

/** Video playback: the element, its clock, and the time a pin was placed at */
const video = ref<HTMLVideoElement>()
const time = ref(0)
const duration = ref(0)
const playing = ref(false)
const pendingTime = ref(0)

/** On a phone the stage is too short for a card at the pin, so it docks to the screen's bottom. */
const phone = window.matchMedia?.('(max-width: 639px)')
const narrow = ref(phone?.matches ?? false)
const onPhoneChange = (e: MediaQueryListEvent) => (narrow.value = e.matches)
const SHEET = 'fixed inset-x-3 bottom-3 z-50 flex justify-center'

function closeComposer() {
  pending.value = null
  general.value = false
  draft.value = ''
}

function closeThread() {
  openId.value = null
  threadDraft.value = ''
}

watch(currentId, () => {
  zoom.value = 1
  closeComposer()
  closeThread()
  hoverId.value = null
  selectedId.value = null
  replyDraft.value = ''
  rejectOpen.value = false
  time.value = 0
  duration.value = 0
  playing.value = false
  quality.value = DEFAULT_QUALITY
  qualityOpen.value = false
  exportOpen.value = false
  dashFailed.value = false
  resume = null
})

const allPins = computed(() => comments.value.filter((c) => c.coordinates))
/** On a video a pin shows only near the second it was placed at. */
const pins = computed(() => (isVideo.value ? pinsAt(allPins.value, time.value) : allPins.value))
const openThread = computed(() => allPins.value.find((c) => c.commentId === openId.value))
const marks = computed(() =>
  comments.value.flatMap((c) => (c.timecodeSec == null ? [] : [c.timecodeSec])),
)
const videoSrc = computed(() => {
  const source = detail.value?.id === currentId.value ? detail.value : current.value
  return source?.videoUrl ?? current.value?.videoUrl
})

/** The sizes this video can play at, and the one picked; the picked size resets per file. */
const qualities = computed(() =>
  videoSrc.value ? videoQualities(videoSrc.value, current.value?.metadata.resolution) : [],
)
const quality = ref(DEFAULT_QUALITY)
const qualityOpen = ref(false)
const exportOpen = ref(false)
const exports = computed(() => (current.value ? exportOptions(current.value) : []))

function pickExport(key: ExportKey) {
  exportOpen.value = false
  if (!current.value) return
  if (key === 'original') emit('download', current.value.id)
  else emit('export', current.value.id, key)
}
const playSrc = computed(
  () => qualities.value.find((q) => q.label === quality.value)?.url ?? videoSrc.value,
)
/** Where to carry on after a quality switch reloads the picture. */
let resume: { at: number; play: boolean } | null = null

function pickQuality(label: string) {
  qualityOpen.value = false
  if (label === quality.value) return
  resume = { at: video.value?.currentTime ?? 0, play: !!video.value && !video.value.paused }
  quality.value = label
}

function onLoaded() {
  duration.value = video.value?.duration ?? 0
  if (!resume || !video.value) return
  const { at, play } = resume
  resume = null
  seek(at)
  if (play) void video.value.play().catch(() => (playing.value = false))
}

/** Width over height of the picture ("16:9" or "1920 × 1080"), so the player frames it without bars. */
const aspect = computed(() => {
  const m = current.value?.metadata
  const found = (m?.aspectRatio ?? m?.resolution)?.match(
    /(\d+(?:\.\d+)?)\s*[^\d.\s]\s*(\d+(?:\.\d+)?)/,
  )
  return found && Number(found[2]) > 0 ? Number(found[1]) / Number(found[2]) : 16 / 9
})

function seek(seconds: number) {
  if (!video.value) return
  video.value.currentTime = seconds
  time.value = seconds
}

function togglePlay() {
  const el = video.value
  if (!el) return
  if (el.paused) void el.play().catch(() => (playing.value = false))
  else el.pause()
}

/** Pins and general comments on a video carry the second they were made at. */
function timecodeNow(): number | null {
  if (!isVideo.value) return null
  video.value?.pause()
  return Math.round((video.value?.currentTime ?? time.value) * 10) / 10
}
const hovered = computed(() =>
  hoverId.value === openId.value
    ? undefined
    : pins.value.find((c) => c.commentId === hoverId.value),
)
const entries = computed(() => timelineEntries(comments.value))
const replyTarget = computed(
  () =>
    comments.value.find((c) => c.commentId === selectedId.value) ?? entries.value.at(-1)?.thread,
)

function showThread(id: string) {
  closeComposer()
  if (openId.value !== id) threadDraft.value = ''
  openId.value = id
  selectedId.value = id
}

/** Picks a timeline entry's thread to reply to, and opens its pin if it has one. */
function selectThread(id: string) {
  selectedId.value = id
  const at = comments.value.find((c) => c.commentId === id)?.timecodeSec
  if (isVideo.value && at != null) {
    video.value?.pause()
    seek(at)
  }
  if (allPins.value.some((c) => c.commentId === id)) showThread(id)
}

function toggleCommentMode() {
  commentMode.value = !commentMode.value
  drag.value = null
  closeComposer()
  closeThread()
}

function toggleGeneral() {
  const open = !general.value
  pending.value = null
  closeThread()
  general.value = open
}

const toneClass = computed(() =>
  current.value
    ? {
        warning: 'bg-warning',
        success: 'bg-success',
        danger: 'bg-danger-strong',
        neutral: 'bg-border-strong',
      }[mediaStatusTone(current.value.status)]
    : '',
)

const { detail } = useMediaDetail(currentId)

const versions = useVersions(currentId)
const historyOpen = ref(false)
const compareFrom = ref<number | null>(null)
const versionUploadOpen = ref(false)
const currentVersion = computed(
  () =>
    versions.versions.value.find((v) => v.current)?.version ??
    (versions.versions.value.length || 1),
)
const pair = computed(() =>
  compareFrom.value === null ? null : comparePair(versions.versions.value, compareFrom.value),
)
const isVideo = computed(() => current.value?.type === 'video')

/** Drive plays the original while it makes the optimised version; the badge below the player says where that is. */
const rendition = useRendition(
  computed(() => currentId.value),
  computed(() => isVideo.value),
)

/**
 * Once the optimised version is ready the player switches to its DASH manifest (Video.js's dash-video element), which
 * adapts the quality by itself. A manifest that cannot play drops back to the original.
 */
const dashFailed = ref(false)
const dashSrc = computed(() => (dashFailed.value ? '' : rendition.manifestUrl.value))

/** Keeps the second and play state across the switch from the original to the manifest. */
watch(dashSrc, (now, before) => {
  if (!now === !before) return
  resume = { at: video.value?.currentTime ?? 0, play: !!video.value && !video.value.paused }
})

function onDashError() {
  resume = { at: video.value?.currentTime ?? 0, play: !!video.value && !video.value.paused }
  dashFailed.value = true
}

/** Plays the stream again from where it stopped, which asks Drive to start the optimisation once more. */
async function retryRendition() {
  resume = { at: video.value?.currentTime ?? 0, play: !!video.value && !video.value.paused }
  await rendition.retry()
  video.value?.load()
}

watch(
  currentId,
  () => {
    historyOpen.value = false
    compareFrom.value = null
    versionUploadOpen.value = false
    void versions.load()
  },
  { immediate: true },
)

function startCompare(version: number) {
  compareFrom.value = version
  historyOpen.value = false
}

async function uploadVersion(file: File, note: string) {
  if (await versions.upload(file, note)) {
    versionUploadOpen.value = false
    emit('versioned')
  }
}

/** The detail response (with EXIF) once loaded, else the list item. */
const rows = computed(() => {
  const source = detail.value?.id === currentId.value ? detail.value : current.value
  return source ? detailRows({ ...source, status: current.value!.status }, timeAgo) : []
})

const more = computed(() => {
  const source = detail.value?.id === currentId.value ? detail.value : current.value
  return source ? moreRows(source) : []
})
const moreOpen = ref(false)
watch(currentId, () => (moreOpen.value = false))

function decide(decision: 'approved' | 'rejected') {
  if (!current.value) return
  // A new rejection needs a reason; undoing one goes straight back to pending.
  if (decision === 'rejected' && current.value.status !== 'rejected') {
    rejectOpen.value = true
    return
  }
  rejectOpen.value = false
  emit('decide', current.value.id, nextStatus(current.value.status, decision))
}

/** Posts the reason as a comment so the team sees it, then rejects the file. */
async function submitRejection(reason: string) {
  if (!current.value) return
  if (await post(reason)) {
    rejectOpen.value = false
    emit('decide', current.value.id, 'rejected')
  }
}

function go(step: 1 | -1) {
  const next = props.items[index.value + step]
  if (next) emit('select', next.id)
}

function dragStart(e: PointerEvent) {
  if (e.button !== 0 || !stage.value) return
  qualityOpen.value = false
  exportOpen.value = false
  const rect = stage.value.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  const at = { x: e.clientX, y: e.clientY }
  drag.value = { from: at, to: at, rect }
}

function dragMove(e: PointerEvent) {
  if (drag.value) drag.value = { ...drag.value, to: { x: e.clientX, y: e.clientY } }
}

/** A click pins a point; a drag selects an area. Either opens the composer. */
function dragEnd(e: PointerEvent) {
  const d = drag.value
  drag.value = null
  if (!d) return
  closeThread()
  general.value = false
  pendingTime.value = timecodeNow() ?? 0
  pending.value = spotFromDrag(d.from, { x: e.clientX, y: e.clientY }, d.rect)
}

/** The rectangle being dragged, as percentages of the picture; null until the pointer has moved. */
const dragBox = computed(() => {
  const d = drag.value
  if (!d) return null
  const spot = spotFromDrag(d.from, d.to, d.rect)
  return isArea(spot) ? spot : null
})

/** Comments with a time, as dots on the strip under the player. */
const seekList = computed(() => seekMarks(comments.value))
const seekTrack = ref<HTMLElement>()

function seekFromTrack(e: MouseEvent) {
  const rect = seekTrack.value?.getBoundingClientRect()
  if (!rect || rect.width <= 0 || !(duration.value > 0)) return
  seek(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) * duration.value)
}

function seekToMark(id: string, at: number) {
  video.value?.pause()
  seek(at)
  if (allPins.value.some((c) => c.commentId === id)) showThread(id)
  else selectedId.value = id
}

async function submitComment() {
  const timecodeSec = pending.value ? pendingTime.value : timecodeNow()
  const coordinates = pending.value
  if (await post(draft.value, { coordinates, timecodeSec: isVideo.value ? timecodeSec : null }))
    closeComposer()
}

async function submitThreadReply() {
  if (!openId.value) return
  if (await post(threadDraft.value, { parentId: openId.value })) threadDraft.value = ''
}

async function submitReply() {
  if (!replyTarget.value) return
  if (await post(replyDraft.value, { parentId: replyTarget.value.commentId })) replyDraft.value = ''
}

function onKey(e: KeyboardEvent) {
  const target = e.target as HTMLElement
  if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') {
    if (e.key === 'Escape') target.blur()
    return
  }
  if (e.key === 'Escape') {
    // Close what floats over the file first, then the viewer.
    if (deleteOpen.value) deleteOpen.value = false
    else if (menuOpen.value) menuOpen.value = false
    else if (historyOpen.value) historyOpen.value = false
    else if (compareFrom.value !== null) compareFrom.value = null
    else if (drag.value) drag.value = null
    else if (openId.value || pending.value || general.value) {
      closeThread()
      closeComposer()
    } else if (commentMode.value) commentMode.value = false
    else emit('close')
  } else if (e.key === ' ' && isVideo.value) {
    e.preventDefault()
    togglePlay()
  } else if (e.key === 'ArrowRight') go(1)
  else if (e.key === 'ArrowLeft') go(-1)
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  phone?.addEventListener('change', onPhoneChange)
  document.body.style.overflow = 'hidden'
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  phone?.removeEventListener('change', onPhoneChange)
  document.body.style.overflow = ''
})
</script>

<template>
  <div
    v-if="current"
    class="fixed inset-0 z-40 flex flex-col bg-canvas"
    role="dialog"
    aria-modal="true"
    :aria-label="current.filename"
  >
    <div class="flex items-center justify-between px-5 py-4 text-sm">
      <button
        type="button"
        class="flex cursor-pointer items-center gap-2 hover:text-muted"
        @click="emit('close')"
      >
        <IconX aria-hidden="true" /> Close
      </button>
      <div class="relative flex items-center gap-3">
        <span class="text-muted">{{ projectName }} · {{ index + 1 }} / {{ items.length }}</span>
        <template v-if="team">
          <button
            type="button"
            class="grid size-8 cursor-pointer place-items-center rounded-full border border-border bg-raised text-white hover:bg-panel"
            aria-label="More actions"
            aria-haspopup="menu"
            :aria-expanded="menuOpen"
            @click="menuOpen = !menuOpen"
          >
            <IconMore aria-hidden="true" />
          </button>
          <div
            v-if="menuOpen"
            class="absolute top-10 right-0 z-20 w-52 space-y-4 rounded-xl border border-border bg-raised px-4 py-3.5 shadow-2xl"
            role="menu"
          >
            <button
              type="button"
              role="menuitem"
              :disabled="!canDownload(current.status)"
              :title="canDownload(current.status) ? undefined : 'Available once released'"
              class="block w-full cursor-pointer text-left hover:text-muted disabled:cursor-not-allowed disabled:opacity-40"
              @click="((menuOpen = false), emit('download', current.id))"
            >
              Download
            </button>
            <button
              type="button"
              role="menuitem"
              class="block w-full cursor-pointer text-left hover:text-muted"
              @click="((menuOpen = false), emit('move', current.id))"
            >
              Move to project…
            </button>
            <button
              type="button"
              role="menuitem"
              class="block w-full cursor-pointer text-left text-danger hover:opacity-80"
              @click="((menuOpen = false), (deleteOpen = true))"
            >
              Delete
            </button>
          </div>
        </template>
      </div>
    </div>

    <div class="flex min-h-0 flex-1 flex-col gap-4 px-5 pb-5 lg:flex-row">
      <!-- Filmstrip -->
      <ul
        class="hidden w-28 shrink-0 flex-col justify-center gap-2 overflow-y-auto md:flex"
        aria-label="Media"
      >
        <li v-for="item in items" :key="item.id">
          <button
            type="button"
            class="block w-full cursor-pointer overflow-hidden rounded-lg border-2"
            :class="item.id === current.id ? 'border-primary' : 'border-transparent opacity-70'"
            :aria-label="item.filename"
            :aria-current="item.id === current.id"
            @click="emit('select', item.id)"
          >
            <img :src="item.url" alt="" loading="lazy" class="aspect-[4/3] w-full object-cover" />
          </button>
        </li>
        <li>
          <button
            type="button"
            class="grid aspect-[4/3] w-full cursor-pointer place-items-center rounded-lg border border-border-strong bg-raised text-xl text-muted hover:text-white"
            aria-label="Upload a new version"
            title="Upload a new version"
            @click="versionUploadOpen = true"
          >
            <IconPlus aria-hidden="true" />
          </button>
        </li>
      </ul>

      <!-- Stage -->
      <div class="relative flex min-w-0 flex-1 flex-col rounded-xl bg-panel">
        <span
          v-if="isVideo && rendition.state.value === 'processing'"
          class="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-canvas/90 px-2.5 py-1 text-xs text-muted"
          role="status"
          title="You are watching the original while the optimised version is made"
          data-test="rendition-processing"
        >
          <IconLoader class="animate-spin" aria-hidden="true" />
          Preparing optimised version
        </span>
        <span
          v-else-if="isVideo && rendition.state.value === 'failed'"
          class="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-danger/50 bg-canvas/90 px-2.5 py-1 text-xs text-danger"
          role="alert"
          title="You are watching the original"
          data-test="rendition-failed"
        >
          Optimisation failed
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1 font-medium text-white hover:underline"
            @click="retryRendition"
          >
            <IconRefresh aria-hidden="true" />
            Retry
          </button>
        </span>
        <VersionCompare v-if="pair" :older="pair.older" :newer="pair.newer" :video="isVideo" />
        <!-- The picture is fitted to this box (container units), never cropped, and centred in it. -->
        <div
          v-else
          class="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4"
          style="container-type: size"
        >
          <div
            ref="stage"
            class="relative"
            :class="{ 'inline-block': !(isVideo && videoSrc) }"
            :style="{
              transform: `scale(${zoom})`,
              transformOrigin: 'center',
              width:
                isVideo && videoSrc
                  ? `min(100cqw, calc((100cqh - 2.5rem) * ${aspect}))`
                  : undefined,
            }"
            data-test="stage"
          >
            <VideoPlayer v-if="isVideo && videoSrc" :aspect="aspect">
              <dash-video
                v-if="dashSrc"
                :key="dashSrc"
                ref="video"
                :src="dashSrc"
                :poster="current.url"
                preload="metadata"
                playsinline
                :aria-label="current.filename"
                @loadedmetadata="onLoaded"
                @durationchange="duration = video?.duration ?? 0"
                @timeupdate="time = video?.currentTime ?? 0"
                @play="playing = true"
                @pause="playing = false"
                @ended="playing = false"
                @error="onDashError"
              />
              <video
                v-else
                ref="video"
                :src="playSrc"
                :poster="current.url"
                preload="metadata"
                playsinline
                :aria-label="current.filename"
                @loadedmetadata="onLoaded"
                @durationchange="duration = video?.duration ?? 0"
                @timeupdate="time = video?.currentTime ?? 0"
                @play="playing = true"
                @pause="playing = false"
                @ended="playing = false"
              />
            </VideoPlayer>
            <img
              v-else
              :src="current.url"
              :alt="current.filename"
              class="block max-w-full select-none"
              style="max-width: 100cqw; max-height: 100cqh"
              draggable="false"
            />
            <span
              v-for="c in pins.filter((p) => isArea(p.coordinates))"
              :key="`area-${c.commentId}`"
              class="pointer-events-none absolute rounded-sm border border-dashed border-primary bg-primary/15"
              :class="{ 'bg-primary/30': c.commentId === openId || c.commentId === hoverId }"
              :style="{
                left: `${c.coordinates!.x}%`,
                top: `${c.coordinates!.y}%`,
                width: `${c.coordinates!.w}%`,
                height: `${c.coordinates!.h}%`,
              }"
              data-test="area"
            />
            <button
              v-for="c in pins"
              :key="c.commentId"
              type="button"
              class="absolute z-20 grid size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-primary text-xs font-medium text-white shadow-lg"
              :class="{ 'ring-2 ring-white/60': c.commentId === openId }"
              :style="{ left: `${c.coordinates!.x}%`, top: `${c.coordinates!.y}%` }"
              :aria-label="`Comment by ${c.author.name}: ${c.text}`"
              :aria-expanded="c.commentId === openId"
              data-test="pin"
              @click.stop="c.commentId === openId ? closeThread() : showThread(c.commentId)"
              @mouseenter="hoverId = c.commentId"
              @mouseleave="hoverId = null"
              @focus="hoverId = c.commentId"
              @blur="hoverId = null"
            >
              {{ initial(c.author.name) }}
            </button>
            <!-- Comment mode: this layer takes the pointer, so the player neither plays nor pauses. -->
            <div
              v-if="commentMode"
              class="absolute inset-x-0 top-0 z-10 cursor-crosshair touch-none"
              :class="isVideo && videoSrc ? 'bottom-16' : 'bottom-0'"
              data-test="comment-layer"
              @pointerdown="dragStart"
              @pointermove="dragMove"
              @pointerup="dragEnd"
              @pointercancel="drag = null"
            />
            <span
              v-if="dragBox"
              class="pointer-events-none absolute rounded-sm border border-dashed border-primary bg-primary/20"
              :style="{
                left: `${dragBox.x}%`,
                top: `${dragBox.y}%`,
                width: `${dragBox.w}%`,
                height: `${dragBox.h}%`,
              }"
              data-test="drag-box"
            />
            <!-- Where the comments sit in time: a strip under the player, in step with its length. -->
            <div
              v-if="isVideo && videoSrc"
              ref="seekTrack"
              class="absolute inset-x-0 top-full mt-2 h-4 cursor-pointer"
              role="group"
              aria-label="Comments on the timeline"
              data-test="seek-marks"
              @click="seekFromTrack"
            >
              <span
                class="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-border-strong"
              />
              <span
                class="absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full bg-primary/60"
                :style="{ width: `${scrubPercent(time, duration)}%` }"
              />
              <button
                v-for="m in seekList"
                :key="m.commentId"
                type="button"
                class="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-primary shadow ring-2 ring-canvas hover:scale-125"
                :style="{ left: `${scrubPercent(m.at, duration)}%` }"
                :title="m.label"
                :aria-label="m.label"
                data-test="seek-mark"
                @click.stop="seekToMark(m.commentId, m.at)"
              />
            </div>
            <div
              v-if="hovered"
              class="pointer-events-none absolute z-10 w-70 max-w-[90vw] rounded-2xl border border-border-strong bg-canvas p-3 shadow-2xl"
              :style="anchorStyle(hovered.coordinates!, zoom)"
              data-test="pin-preview"
            >
              <CommentCard :comment="hovered" />
            </div>
            <Teleport to="body" :disabled="!narrow">
              <div
                v-if="openThread"
                :class="narrow ? SHEET : 'absolute z-20'"
                :style="narrow ? undefined : anchorStyle(openThread.coordinates!, zoom)"
                @click.stop
              >
                <CommentThread
                  v-model="threadDraft"
                  :thread="openThread"
                  :posting="posting"
                  @close="closeThread"
                  @submit="submitThreadReply"
                />
              </div>
            </Teleport>
            <template v-if="pending">
              <span
                v-if="isArea(pending)"
                class="pointer-events-none absolute rounded-sm border border-dashed border-primary bg-primary/20"
                :style="{
                  left: `${pending.x}%`,
                  top: `${pending.y}%`,
                  width: `${pending.w}%`,
                  height: `${pending.h}%`,
                }"
                data-test="pending-area"
              />
              <span
                class="absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/40 ring-2 ring-primary"
                :style="{ left: `${pending.x}%`, top: `${pending.y}%` }"
                data-test="pending-pin"
              />
              <Teleport to="body" :disabled="!narrow">
                <div
                  :class="narrow ? SHEET : 'absolute z-20 cursor-default'"
                  :style="narrow ? undefined : anchorStyle(pending, zoom)"
                  @click.stop
                >
                  <CommentComposer
                    v-model="draft"
                    class="max-w-[90vw]!"
                    :posting="posting"
                    @close="closeComposer"
                    @submit="submitComment"
                  />
                </div>
              </Teleport>
            </template>
          </div>
        </div>

        <div v-if="general" class="absolute inset-x-4 bottom-20 z-10 flex justify-center">
          <CommentComposer
            v-model="draft"
            :posting="posting"
            @close="closeComposer"
            @submit="submitComment"
          />
        </div>

        <div
          v-if="historyOpen"
          class="absolute inset-0 z-30 grid place-items-center"
          @click.self="historyOpen = false"
        >
          <VersionPopover
            :versions="versions.versions.value"
            :status="current.status"
            :can-compare="versions.versions.value.length > 1"
            @compare="startCompare"
            @close="historyOpen = false"
          />
        </div>

        <RejectDialog
          :open="rejectOpen"
          :filename="current.filename"
          :posting="posting"
          :error="error"
          @close="rejectOpen = false"
          @submit="submitRejection"
        />

        <DeleteDialog
          floating
          :open="deleteOpen"
          :filename="current.filename"
          :count="1"
          :busy="busy"
          :error="actionError"
          @close="deleteOpen = false"
          @confirm="emit('remove', current.id)"
        />

        <p
          v-if="!pair && (commentMode || (isVideo && videoSrc))"
          class="flex items-center justify-center gap-2 px-6 pb-2 text-center text-xs text-muted"
          data-test="pin-hint"
        >
          <template v-if="commentMode">
            Click the picture to comment, or drag to select an area.
            <button
              type="button"
              class="cursor-pointer text-white hover:underline"
              data-test="whole-file"
              @click="toggleGeneral"
            >
              Comment on the whole file
            </button>
          </template>
          <template v-else>
            {{ marks.length }} timecoded {{ marks.length === 1 ? 'pin' : 'pins' }} · turn on comment
            mode to add one
          </template>
        </p>

        <div class="flex justify-center pb-4">
          <div
            class="flex items-center rounded-full border border-border-strong bg-canvas py-1.5 pr-1.5 pl-2 text-lg sm:gap-1"
          >
            <button
              type="button"
              class="grid size-8 cursor-pointer place-items-center rounded-full text-muted hover:text-white disabled:cursor-default disabled:opacity-30"
              :disabled="index <= 0"
              aria-label="Previous"
              @click="go(-1)"
            >
              <IconChevronLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              class="grid size-8 cursor-pointer place-items-center rounded-full text-muted hover:text-white disabled:cursor-default disabled:opacity-30"
              :disabled="index >= items.length - 1"
              aria-label="Next"
              @click="go(1)"
            >
              <IconChevronRight aria-hidden="true" />
            </button>
            <span class="h-5 w-px bg-panel" />
            <button
              type="button"
              class="grid size-8 cursor-pointer place-items-center rounded-full text-muted hover:text-white disabled:cursor-default disabled:opacity-30"
              :disabled="zoom <= ZOOM_MIN"
              aria-label="Zoom out"
              @click="zoom = nextZoom(zoom, -1)"
            >
              <IconZoomOut aria-hidden="true" />
            </button>
            <button
              type="button"
              class="grid size-8 cursor-pointer place-items-center rounded-full text-muted hover:text-white disabled:cursor-default disabled:opacity-30"
              :disabled="zoom >= ZOOM_MAX"
              aria-label="Zoom in"
              @click="zoom = nextZoom(zoom, 1)"
            >
              <IconZoomIn aria-hidden="true" />
            </button>
            <button
              type="button"
              class="grid size-8 cursor-pointer place-items-center rounded-full text-muted hover:text-white disabled:cursor-default disabled:opacity-30"
              title="Fit to screen"
              aria-label="Fit to screen"
              @click="zoom = 1"
            >
              <IconMaximize aria-hidden="true" />
            </button>
            <span v-if="qualities.length && !dashSrc" class="relative grid">
              <button
                type="button"
                class="grid size-8 cursor-pointer place-items-center rounded-full hover:text-white"
                :class="qualityOpen ? 'bg-panel text-white' : 'text-muted'"
                aria-haspopup="menu"
                :aria-expanded="qualityOpen"
                title="Quality"
                aria-label="Quality"
                @click="qualityOpen = !qualityOpen"
              >
                <IconSettings aria-hidden="true" />
              </button>
              <div
                v-if="qualityOpen"
                class="absolute bottom-full left-1/2 z-30 mb-3 w-44 -translate-x-1/2 rounded-xl border border-border-strong bg-canvas p-1.5 text-sm shadow-2xl"
                role="menu"
                aria-label="Quality"
                data-test="quality-menu"
              >
                <p class="px-2.5 pt-1 pb-1.5 text-xs text-muted">Quality</p>
                <button
                  v-for="q in qualities"
                  :key="q.label"
                  type="button"
                  role="menuitemradio"
                  :aria-checked="q.label === quality"
                  class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-panel"
                  :class="{ 'bg-panel': q.label === quality }"
                  @click="pickQuality(q.label)"
                >
                  <span>{{ q.label }}</span>
                  <IconCheck v-if="q.label === quality" class="text-white" aria-hidden="true" />
                  <span v-else class="text-xs text-muted">{{ q.hint }}</span>
                </button>
              </div>
            </span>
            <span class="h-5 w-px bg-panel" />
            <button
              type="button"
              class="grid size-8 cursor-pointer place-items-center rounded-full hover:text-white"
              :class="commentMode ? 'bg-primary text-white' : 'text-muted'"
              :aria-pressed="commentMode"
              title="Comment mode: click or drag on the picture to comment"
              aria-label="Add comment"
              @click="toggleCommentMode"
            >
              <IconComment aria-hidden="true" />
            </button>
            <span class="relative grid">
              <button
                type="button"
                class="grid size-8 cursor-pointer place-items-center rounded-full hover:text-white disabled:cursor-default disabled:opacity-30"
                :class="exportOpen ? 'bg-panel text-white' : 'text-muted'"
                :disabled="!canDownload(current.status)"
                :title="canDownload(current.status) ? 'Download' : 'Available once released'"
                aria-label="Download"
                :aria-haspopup="exports.length ? 'menu' : undefined"
                :aria-expanded="exports.length ? exportOpen : undefined"
                @click="exports.length ? (exportOpen = !exportOpen) : emit('download', current.id)"
              >
                <IconDownload aria-hidden="true" />
              </button>
              <div
                v-if="exportOpen && exports.length"
                class="absolute bottom-full left-1/2 z-30 mb-3 w-56 -translate-x-1/2 rounded-xl border border-border-strong bg-canvas p-1.5 text-sm shadow-2xl"
                role="menu"
                aria-label="Export as"
                data-test="export-menu"
              >
                <p class="px-2.5 pt-1 pb-1.5 text-xs text-muted">Export as</p>
                <button
                  v-for="o in exports"
                  :key="o.key"
                  type="button"
                  role="menuitem"
                  class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left hover:bg-panel"
                  @click="pickExport(o.key)"
                >
                  <span>{{ o.label }}</span>
                  <span class="text-xs text-muted">{{ o.hint }}</span>
                </button>
              </div>
            </span>
            <template v-if="canReview(current.status)">
              <span class="h-5 w-px bg-panel" />
              <button
                type="button"
                class="grid size-8 cursor-pointer place-items-center rounded-full"
                :class="
                  current.status === 'rejected'
                    ? 'bg-danger-strong text-white'
                    : 'text-muted hover:bg-danger-strong/30 hover:text-white'
                "
                :aria-pressed="current.status === 'rejected'"
                aria-label="Not approved"
                @click="decide('rejected')"
              >
                <IconX aria-hidden="true" />
              </button>
              <button
                type="button"
                class="grid size-9 cursor-pointer place-items-center rounded-full bg-primary text-white hover:bg-primary-hover"
                :class="{ 'ring-2 ring-white': current.status === 'approved' }"
                :aria-pressed="current.status === 'approved'"
                aria-label="Approve"
                @click="decide('approved')"
              >
                <IconCheck aria-hidden="true" />
              </button>
            </template>
          </div>
        </div>
      </div>

      <!-- Details + activity -->
      <aside
        class="flex w-full shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-raised max-lg:max-h-[45vh] lg:w-80"
      >
        <div class="space-y-4 overflow-y-auto p-5">
          <div class="flex items-start justify-between gap-2">
            <h2 class="min-w-0 break-words text-lg font-semibold">{{ current.filename }}</h2>
            <span
              class="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-white"
              :class="toneClass"
            >
              {{ mediaStatusLabel(current.status) }}
            </span>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              class="h-8 cursor-pointer rounded-lg border border-border-strong px-3 text-xs font-medium hover:bg-panel"
              :aria-expanded="historyOpen"
              data-test="version-button"
              @click="historyOpen = !historyOpen"
            >
              Version {{ currentVersion }} · History
            </button>
            <button
              v-if="pair"
              type="button"
              class="h-8 cursor-pointer rounded-lg bg-primary px-3 text-xs font-medium text-white hover:bg-primary-hover"
              @click="compareFrom = null"
            >
              Exit compare
            </button>
          </div>

          <dl class="space-y-2 text-sm">
            <div v-for="row in rows" :key="row.label" class="flex justify-between gap-4">
              <dt class="text-muted">{{ row.label }}</dt>
              <dd class="text-right">{{ row.value }}</dd>
            </div>
            <template v-if="more.length">
              <div class="flex justify-between gap-4">
                <dt class="text-muted">More</dt>
                <dd>
                  <button
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-1"
                    :aria-expanded="moreOpen"
                    @click="moreOpen = !moreOpen"
                  >
                    {{ moreOpen ? 'Hide' : 'Show' }}
                    <IconChevronDown
                      class="transition-transform"
                      :class="{ 'rotate-180': moreOpen }"
                      aria-hidden="true"
                    />
                  </button>
                </dd>
              </div>
              <template v-if="moreOpen">
                <div v-for="row in more" :key="row.label" class="flex justify-between gap-4">
                  <dt class="text-muted">{{ row.label }}</dt>
                  <dd class="text-right">
                    <a
                      v-if="row.href"
                      :href="row.href"
                      target="_blank"
                      rel="noopener"
                      class="inline-flex items-center gap-1 hover:underline"
                    >
                      {{ row.value }}
                      <IconExternal aria-hidden="true" />
                    </a>
                    <template v-else>{{ row.value }}</template>
                  </dd>
                </div>
              </template>
            </template>
          </dl>

          <section aria-labelledby="activity-title" class="space-y-3">
            <h3 id="activity-title" class="text-sm font-medium">
              Activity Timeline · {{ entries.length }}
            </h3>
            <p v-if="loading && !comments.length" class="text-xs text-muted">Loading…</p>
            <p v-else-if="!comments.length" class="text-xs text-muted">
              No comments yet. Click the image to pin one.
            </p>
            <ul class="space-y-3">
              <li v-for="e in entries" :key="e.comment.commentId" data-test="comment">
                <button
                  type="button"
                  class="flex w-full cursor-pointer gap-2 rounded-lg text-left hover:bg-white/5"
                  :aria-current="e.thread.commentId === replyTarget?.commentId"
                  @click="selectThread(e.thread.commentId)"
                >
                  <CommentAvatar :name="e.comment.author.name" />
                  <span class="block min-w-0 space-y-0.5">
                    <span class="block text-xs break-words text-muted">
                      <template v-if="e.thread.timecodeSec != null"
                        >{{ formatTimecode(e.thread.timecodeSec) }} ·
                      </template>
                      {{ e.comment.author.name }} · {{ e.comment.author.role }} ·
                      {{ timeAgo(e.comment.createdAt) }}
                    </span>
                    <span class="block text-sm break-words text-soft">{{ e.comment.text }}</span>
                  </span>
                </button>
              </li>
            </ul>
            <p v-if="error" class="text-xs text-danger" role="alert">{{ error }}</p>
            <form v-if="replyTarget" class="space-y-3 pt-1" @submit.prevent="submitReply">
              <label class="flex flex-wrap items-center gap-2 border-b border-white/10 py-0.5">
                <span class="flex max-w-full items-center gap-2 text-sm text-muted">
                  <IconComment class="shrink-0 opacity-60" aria-hidden="true" />
                  <span class="truncate">Reply to {{ replyTarget.author.name }}</span>
                </span>
                <input
                  v-model="replyDraft"
                  type="text"
                  autocomplete="off"
                  class="h-9 min-w-32 flex-1 rounded-lg border border-white/10 bg-white/5 px-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <button
                type="submit"
                :disabled="posting || !replyDraft.trim()"
                class="h-9 cursor-pointer rounded-lg bg-white px-6 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:opacity-40"
              >
                {{ posting ? 'Posting…' : 'Reply' }}
              </button>
            </form>
          </section>
        </div>
      </aside>
    </div>

    <VersionUploadDialog
      :open="versionUploadOpen"
      :filename="current.filename"
      :current-version="currentVersion"
      :kind="current.type"
      :state="versions.state.value"
      :progress="versions.progress.value"
      :error="versions.uploadError.value"
      @close="((versionUploadOpen = false), versions.reset())"
      @submit="uploadVersion"
    />
  </div>
</template>