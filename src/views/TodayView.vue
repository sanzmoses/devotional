<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Check, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import AppHeader from '../components/AppHeader.vue'
import MiniShelf from '../components/MiniShelf.vue'
import { FIRST_DAY, LAST_DAY, addDays, dayDate, isPlanDay, nearestPlanDay, readingsOn } from '../data/reading-plan.js'
import { today } from '../composables/today.js'
import { loadChapter } from '../services/bible.js'
import { usePlayerStore } from '../stores/player.js'
import { useProgressStore } from '../stores/progress.js'

const POETRY_AND_PROPHETS = new Set([
  'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Songs', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel',
  'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
])

const route = useRoute()
const router = useRouter()
const progress = useProgressStore()
const player = usePlayerStore()

const day = computed(() => nearestPlanDay(isPlanDay(route.query.day) ? route.query.day : today.value))
const readings = computed(() => readingsOn(day.value))
const isToday = computed(() => day.value === today.value)
const planIsOver = computed(() => today.value > LAST_DAY)

const format = (key, options) => dayDate(key).toLocaleDateString('en-US', options)
const longDate = computed(() => format(day.value, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }))

const showDay = (key) => router.replace({ name: 'today', query: key === today.value ? {} : { day: key } })
const move = (days) => showDay(nearestPlanDay(addDays(day.value, days)))

const week = computed(() => {
  const sunday = addDays(day.value, -dayDate(day.value).getDay())
  return Array.from({ length: 7 }, (_, index) => addDays(sunday, index))
})

const dateInput = ref()
const pickDate = () => dateInput.value.showPicker?.()
const onDatePicked = (event) => {
  if (isPlanDay(event.target.value)) showDay(event.target.value)
}

const readCount = computed(() => readings.value.filter(({ ref: reading }) => progress.isRead(day.value, reading)).length)
const summary = computed(() => {
  const total = readings.value.length
  if (readCount.value === total) return total === 1 ? 'Read' : 'All read'
  return total === 1 ? 'One reading' : `${readCount.value} of ${total} read`
})

const ribbon = ({ testament, book }) =>
  testament === 'NT' ? 'var(--gold)' : POETRY_AND_PROPHETS.has(book) ? 'var(--blue)' : 'var(--red)'

const names = (list) => new Intl.ListFormat('en', { type: 'conjunction' }).format(list)

const minutes = computed(() => readings.value.reduce((sum, reading) => sum + reading.minutes, 0))
const isPlayingDay = computed(() => player.isPlaying && player.track.day === day.value)
const canContinue = computed(() =>
  player.track?.day === day.value && player.position > 0 && player.position < player.length - 1)
const listenLabel = computed(() => {
  if (isPlayingDay.value) return 'Pause'
  if (canContinue.value) return 'Continue listening'
  return ['Listen', 'Listen to both', 'Listen to all'][Math.min(readings.value.length, 3) - 1] + `, ${minutes.value} min`
})

function listen() {
  if (isPlayingDay.value) return player.pause()
  if (canContinue.value) return player.play()
  const firstUnread = readings.value.findIndex(({ ref: reading }) => !progress.isRead(day.value, reading))
  player.play(day.value, Math.max(0, firstUnread))
}

// Have the text ready before the reader taps a chapter
watch(readings, (list) => list.forEach((reading) => loadChapter(reading).catch(() => {})), { immediate: true })
</script>

<template>
  <AppHeader />
  <main class="page">
    <div class="day-heading">
      <h1>{{ isToday ? 'Today' : format(day, { weekday: 'long' }) }}</h1>
      <button type="button" class="icon-button" aria-label="Previous week" :disabled="week[0] <= FIRST_DAY" @click="move(-7)">
        <ChevronLeft :size="26" aria-hidden="true" />
      </button>
      <button type="button" class="icon-button" aria-label="Next week" :disabled="week[6] >= LAST_DAY" @click="move(7)">
        <ChevronRight :size="26" aria-hidden="true" />
      </button>
    </div>
    <p class="date">
      <span class="date-text">{{ longDate }}</span>
      <input ref="dateInput" type="date" aria-label="Go to a date" :value="day" :min="FIRST_DAY" :max="LAST_DAY" @click="pickDate" @change="onDatePicked">
    </p>

    <div class="week">
      <button
        v-for="key in week"
        :key="key"
        type="button"
        :disabled="!isPlanDay(key)"
        :aria-pressed="key === day"
        :aria-label="format(key, { weekday: 'long', month: 'long', day: 'numeric' }) + (progress.isDayRead(key) && isPlanDay(key) ? ', read' : '')"
        @click="showDay(key)"
      >
        {{ format(key, { weekday: 'short' }).slice(0, 2) }}
        <b>{{ dayDate(key).getDate() }}</b>
        <i :class="{ done: isPlanDay(key) && progress.isDayRead(key) }"></i>
      </button>
    </div>

    <section v-if="progress.needsIntro" class="box intro">
      <h2>Already reading along?</h2>
      <p>Tick everything before today in one go, so your bookshelf matches.</p>
      <button type="button" class="button button-main" @click="progress.markAllRead(progress.beforeStart)">Mark earlier days as read</button>
      <button type="button" class="button" @click="progress.skipIntro()">Start fresh from today</button>
    </section>

    <p v-if="planIsOver" class="box">The plan finished on {{ format(LAST_DAY, { month: 'long', day: 'numeric', year: 'numeric' }) }}.</p>

    <p class="soft">{{ summary }}</p>
    <ul class="readings">
      <li v-for="(reading, index) in readings" :key="reading.ref">
        <svg viewBox="0 0 22 52" aria-hidden="true"><path d="M0 0h22v52l-11-9-11 9z" :fill="ribbon(reading)" /></svg>
        <RouterLink :to="`/read/${day}/${index}`">
          <b>{{ reading.label }}</b>
          <span>About {{ reading.minutes }} min to hear{{ reading.verses ? ', full chapter' : '' }}</span>
          <span v-if="progress.readByOthers(day, reading.ref).length">{{ names(progress.readByOthers(day, reading.ref)) }} read this</span>
        </RouterLink>
        <button
          type="button"
          class="tick"
          :aria-pressed="progress.isRead(day, reading.ref)"
          :aria-label="`Mark ${reading.label} as read`"
          @click="progress.setRead(day, reading.ref, !progress.isRead(day, reading.ref))"
        >
          <i><Check :size="18" :stroke-width="3" aria-hidden="true" /></i>
        </button>
      </li>
    </ul>

    <div class="actions">
      <button type="button" class="button button-main" @click="listen">{{ listenLabel }}</button>
      <button v-if="!isToday && !planIsOver" type="button" class="button" @click="showDay(today)">Back to today</button>
      <p v-if="progress.saveFailed" class="small" role="alert">This browser is not letting the app save your ticks. Turn off private browsing to keep them.</p>
      <RouterLink v-if="isToday && progress.missed.length" to="/journey" class="catch-up">
        {{ progress.missed.length === 1 ? '1 earlier reading' : `${progress.missed.length} earlier readings` }} to catch up on
      </RouterLink>
      <MiniShelf :shelves="progress.shelves" />
    </div>
  </main>
</template>

<style scoped>
.day-heading { display: flex; align-items: center; }
.day-heading h1 { flex: 1; }

.date {
  position: relative;
  display: inline-block;
  color: var(--soft);
}

.date-text { text-decoration: underline dotted; text-underline-offset: 4px; }

/* The real date field lies invisibly over the text, so a tap opens the phone's own picker */
.date input {
  position: absolute;
  inset: -10px 0;
  width: 100%;
  height: auto;
  opacity: 0;
  cursor: pointer;
}

.date:focus-within { outline: 3px solid var(--gold); outline-offset: 2px; }

.week {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  margin: 14px -6px 18px;
}

.week button {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 1px;
  min-height: 62px;
  border-radius: 12px;
  color: var(--soft);
  font-size: 14px;
  line-height: 1.3;
}

.week b { color: var(--ink); font-size: 18px; line-height: 1.2; }

.week i {
  width: 14px;
  height: 4px;
  border-radius: 2px;
  background: var(--line);
}

.week i.done { background: var(--gold); }

.week [aria-pressed='true'],
.week [aria-pressed='true'] b {
  background: var(--action);
  color: var(--on-action);
}

.intro { margin-bottom: 18px; }

.readings { margin: 0; padding: 0; list-style: none; }

.readings li {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) 48px;
  gap: 14px;
  align-items: center;
  border-bottom: 1px solid var(--line);
}

.readings li > svg { width: 22px; height: 52px; align-self: start; }

.readings a {
  display: grid;
  gap: 3px;
  padding: 15px 0;
  color: var(--soft);
  font-size: 15px;
  line-height: 1.35;
  text-decoration: none;
}

.readings a b { color: var(--ink); font: 700 24px/1.05 var(--serif); }

.tick { display: grid; place-items: center; width: 48px; height: 48px; }

.tick i {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 2px solid var(--soft);
  border-radius: 50%;
}

.tick svg { width: 18px; height: 18px; opacity: 0; }

.tick[aria-pressed='true'] i {
  border-color: var(--action);
  background: var(--action);
  color: var(--on-action);
}

.tick[aria-pressed='true'] svg { opacity: 1; }

.actions { display: grid; gap: 14px; margin-top: 20px; }

.catch-up { display: grid; place-items: center; min-height: 44px; }
</style>
