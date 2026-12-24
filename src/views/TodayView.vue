<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import Bookcase from '../components/Bookcase.vue'
import JourneyCards from '../components/JourneyCards.vue'
import MiniShelf from '../components/MiniShelf.vue'
import ReadingList from '../components/ReadingList.vue'
import { FIRST_DAY, LAST_DAY, addDays, dayDate, isPlanDay, nearestPlanDay, readingsOn } from '../data/reading-plan.js'
import { isWide } from '../composables/screen.js'
import { today } from '../composables/today.js'
import { minutesToHear } from '../composables/voice.js'
import { loadChapter } from '../services/bible.js'
import { usePlayerStore } from '../stores/player.js'
import { useProgressStore } from '../stores/progress.js'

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

const minutes = computed(() => readings.value.reduce((sum, reading) => sum + minutesToHear(reading), 0))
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
  <main class="split">
    <div class="page">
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

      <p v-if="planIsOver" class="box">The plan finished on {{ format(LAST_DAY, { month: 'long', day: 'numeric', year: 'numeric' }) }}.</p>

      <ReadingList :day="day" />

      <div class="actions">
        <button type="button" class="button button-main" @click="listen">{{ listenLabel }}</button>
        <button v-if="!isToday && !planIsOver" type="button" class="button" @click="showDay(today)">Back to today</button>
        <p v-if="progress.saveFailed" class="small" role="alert">This browser is not letting the app save your ticks. Turn off private browsing to keep them.</p>

        <!-- A phone keeps these on Journey -->
        <JourneyCards v-if="isWide" />
        <MiniShelf v-else />
      </div>
    </div>

    <div v-if="isWide" class="shelves"><Bookcase /></div>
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

.actions { display: grid; gap: 14px; margin-top: 20px; }

@media (hover: hover) {
  .week [aria-pressed='false']:not(:disabled):hover { background: var(--tint); }
}

@media (min-width: 1000px) {
  .actions { gap: 20px; }
}
</style>
