<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Info } from 'lucide-vue-next'
import ReadingList from '../components/ReadingList.vue'
import SettingsPanel from '../components/SettingsPanel.vue'
import SkeletonText from '../components/SkeletonText.vue'
import { dayDate, readingsOn } from '../data/reading-plan.js'
import { showBook } from '../composables/book-details.js'
import { isWide } from '../composables/screen.js'
import { today } from '../composables/today.js'
import { settings } from '../composables/settings.js'
import { minutesToHear } from '../composables/voice.js'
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

const dayRoute = computed(() => ({ name: 'today', query: props.day === today.value ? {} : { day: props.day } }))
const dayLabel = computed(() =>
  dayDate(props.day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))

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
  else router.push(dayRoute.value)
}
</script>

<template>
  <main class="split">
    <aside v-if="isWide" class="day">
      <div>
        <h2><RouterLink :to="dayRoute">{{ dayLabel }}</RouterLink></h2>
        <ReadingList :day="day" :current="index" />
      </div>
    </aside>

    <div class="page read" :style="{ '--text-size': `${settings.textSize}px` }">
      <div class="heading">
        <h1>{{ reading.label }}</h1>
        <button type="button" class="icon-button" aria-label="Smaller text" :disabled="settings.textSize <= 16" @click="changeTextSize(-2)">A</button>
        <button type="button" class="icon-button larger" aria-label="Larger text" :disabled="settings.textSize >= 32" @click="changeTextSize(2)">A</button>
        <SettingsPanel v-if="!isWide" />
      </div>
      <p class="soft small">
        {{ TRANSLATION_NAME }}. <a :href="esvUrl(reading.ref)" target="_blank" rel="noopener">Open in ESV</a>
      </p>
      <button type="button" class="about" aria-haspopup="dialog" @click="showBook(reading.book)">
        <Info :size="20" aria-hidden="true" />
        About {{ reading.book }}: who wrote it, when and why
      </button>

      <button v-if="!player.isTrack(day, index)" type="button" class="button listen" @click="player.play(day, index)">
        Listen to this chapter, {{ minutesToHear(reading) }} min
      </button>

      <div v-if="hasFailed" class="box message" role="alert">
        <p>The text could not load. Check your connection.</p>
        <button type="button" class="button" @click="load">Try again</button>
      </div>
      <SkeletonText v-else-if="!passage" class="passage" :label="`Loading ${reading.label}`" :paragraphs="[4, 6, 3, 5]" />

      <article v-else class="passage">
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
    </div>
  </main>
</template>

<style scoped>
.read { padding-top: calc(16px + env(safe-area-inset-top)); }

.heading { display: flex; align-items: center; }
.heading h1 { flex: 1; font-size: 30px; }

.heading .icon-button { font: 700 17px/1 var(--serif); }
.heading .larger { font-size: 26px; }

.about {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-top: 10px;
  padding: 6px 14px 6px 11px;
  border-radius: 22px;
  background: var(--tint);
  color: var(--action);
  font-size: 16px;
  font-weight: 700;
  line-height: 1.2;
  text-align: left;
}

.about svg { flex: none; }

.listen { margin-top: 14px; }
.message { margin-top: 20px; }

.passage { margin-top: 18px; font: var(--text-size)/1.55 var(--serif); }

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

@media (hover: hover) {
  .about:hover { text-decoration: underline; }
}

@media (min-width: 1000px) {
  .day { padding: 32px var(--edge); border-right: 1px solid var(--line); }
  .day > div { position: sticky; top: calc(var(--header) + 32px); }
  .day h2 { margin-bottom: 14px; font-size: 26px; }
  .day h2 a { color: inherit; text-decoration: none; }
  .day h2 a:hover { text-decoration: underline; }

  /* Lines of about 75 characters at any text size */
  .read {
    justify-self: center;
    width: 100%;
    max-width: calc(max(18px, var(--text-size)) * 33 + 2 * var(--edge));
    padding-top: 32px;
  }

  .heading h1 { font-size: 40px; }
}
</style>
