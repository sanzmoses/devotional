<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { readingsOn } from '../data/reading-plan.js'
import { today } from '../composables/today.js'
import { settings } from '../composables/settings.js'
import { TRANSLATION_NAME, esvUrl, formatPassage, loadChapter } from '../services/bible.js'
import { usePlayerStore } from '../stores/player.js'
import { useProgressStore } from '../stores/progress.js'

const props = defineProps({
  day: { type: String, required: true },
  index: { type: Number, required: true },
})

const router = useRouter()
const player = usePlayerStore()
const progress = useProgressStore()

const readings = computed(() => readingsOn(props.day))
const reading = computed(() => readings.value[props.index])
const nextReading = computed(() => readings.value[props.index + 1])
const isRead = computed(() => progress.isRead(props.day, reading.value.ref))

const passage = ref(null)
const hasFailed = ref(false)

async function load() {
  const wanted = reading.value
  passage.value = null
  hasFailed.value = false
  try {
    const content = await loadChapter(wanted)
    if (reading.value === wanted) passage.value = formatPassage(content, wanted.verses)
  } catch {
    if (reading.value === wanted) hasFailed.value = true
  }
}

watch(reading, () => {
  load()
  if (!player.isPlaying) player.cue(props.day, props.index)
}, { immediate: true })

// When the audio moves on to the next chapter, the text follows
watch(() => player.track, (track, previous) => {
  const wasThisReading = previous?.day === props.day && previous.index === props.index
  if (track && wasThisReading) router.replace(`/read/${track.day}/${track.index}`)
})

const changeTextSize = (step) => {
  settings.textSize = Math.max(16, Math.min(32, settings.textSize + step))
}

const finishLabel = computed(() => {
  if (nextReading.value) return `${isRead.value ? 'Next' : 'Mark as read, then'} ${nextReading.value.label}`
  return isRead.value ? 'Done' : 'Mark as read and finish'
})

function finish() {
  if (!isRead.value) progress.setRead(props.day, reading.value.ref)
  if (nextReading.value) router.push(`/read/${props.day}/${props.index + 1}`)
  else router.push({ name: 'today', query: props.day === today.value ? {} : { day: props.day } })
}
</script>

<template>
  <main class="page read">
    <div class="heading">
      <h1>{{ reading.label }}</h1>
      <button type="button" class="icon-button" aria-label="Smaller text" :disabled="settings.textSize <= 16" @click="changeTextSize(-2)">A</button>
      <button type="button" class="icon-button larger" aria-label="Larger text" :disabled="settings.textSize >= 32" @click="changeTextSize(2)">A</button>
    </div>
    <p class="soft small">
      {{ TRANSLATION_NAME }}. <a :href="esvUrl(reading)" target="_blank" rel="noopener">Open in ESV</a>
    </p>

    <button v-if="!player.isTrack(day, index)" type="button" class="button listen" @click="player.play(day, index)">
      Listen to this chapter, {{ reading.minutes }} min
    </button>

    <div v-if="hasFailed" class="box message" role="alert">
      <p>The text could not load. Check your connection.</p>
      <button type="button" class="button" @click="load">Try again</button>
    </div>
    <p v-else-if="!passage" class="soft message" role="status">Loading…</p>

    <article v-else class="passage" :style="{ fontSize: `${settings.textSize}px` }">
      <template v-for="(block, blockIndex) in passage" :key="blockIndex">
        <h2 v-if="block.type === 'heading'">{{ block.text }}</h2>
        <p v-else>
          <span
            v-for="(line, lineIndex) in block.lines"
            :key="lineIndex"
            class="line"
            :class="{ title: line.isTitle, poetry: line.indent }"
            :style="{ '--indent': line.indent }"
          >
            <template v-for="(run, runIndex) in line.runs" :key="runIndex"><sup v-if="run.number">{{ run.number }}</sup>{{ run.text + ' ' }}</template>
          </span>
        </p>
      </template>
      <button type="button" class="button button-main" @click="finish">{{ finishLabel }}</button>
    </article>
  </main>
</template>

<style scoped>
.read { padding-top: calc(16px + env(safe-area-inset-top)); }

.heading { display: flex; align-items: center; }
.heading h1 { flex: 1; font-size: 30px; }

.heading .icon-button { font: 700 17px/1 var(--serif); }
.heading .larger { font-size: 26px; }

.listen { margin-top: 14px; }
.message { margin-top: 20px; }

.passage { margin-top: 18px; font-family: var(--serif); line-height: 1.55; }

.passage h2 { margin: 1.3em 0 0.4em; font-size: 1.05em; line-height: 1.25; }
.passage h2:first-child { margin-top: 0; }
.passage p { margin-bottom: 0.7em; }

.line { display: block; }
.line.title { color: var(--soft); font-style: italic; }

/* Wrapped lines of poetry hang under their first word */
.line.poetry { padding-left: calc(var(--indent) * 1.1em + 0.6em); text-indent: -1.1em; }

sup {
  margin-right: 3px;
  color: var(--red);
  font: 700 13px/0 var(--sans);
}

.passage .button { margin-top: 26px; font-family: var(--sans); }
</style>
