<script setup>
import { computed } from 'vue'
import { dayDate } from '../data/reading-plan.js'
import { today } from '../composables/today.js'
import { useProgressStore } from '../stores/progress.js'

const SHOWN = 5

const progress = useProgressStore()
const shown = computed(() => progress.missed.slice(0, SHOWN))
const hasStarted = computed(() => progress.startDay < today.value)

const formatDay = (day, month = 'short') => dayDate(day).toLocaleDateString('en-US', { month, day: 'numeric' })
const count = ({ length }) => (length === 1 ? '1 earlier reading is' : `${length} earlier readings are`)
</script>

<template>
  <section class="box">
    <template v-if="progress.lastBulk.length">
      <h2>Marked as read</h2>
      <p>{{ count(progress.lastBulk) }} ticked.</p>
      <button type="button" class="button" @click="progress.undoBulk()">Undo</button>
    </template>

    <template v-else-if="!hasStarted && progress.beforeStart.length">
      <h2>Already reading along?</h2>
      <p>Tick everything before today in one go, so the bookshelf matches.</p>
      <button type="button" class="button" @click="progress.markAllRead(progress.beforeStart)">Mark everything before today as read</button>
    </template>

    <template v-else>
      <template v-if="progress.missed.length">
        <h2>Catch up</h2>
        <p>{{ count(progress.missed) }} not ticked.</p>
        <ul>
          <li v-for="{ day, index, reading } in shown" :key="`${day}-${index}`">
            <RouterLink :to="`/read/${day}/${index}`">
              <span>{{ reading.label }}</span>
              <span class="soft">{{ formatDay(day) }}</span>
            </RouterLink>
          </li>
        </ul>
        <p v-if="progress.missed.length > SHOWN" class="soft small">And {{ progress.missed.length - SHOWN }} more after these.</p>
        <button type="button" class="button" @click="progress.markAllRead(progress.missed)">
          {{ progress.missed.length === 1 ? 'Mark it as read' : `Mark all ${progress.missed.length} as read` }}
        </button>
      </template>
      <template v-else>
        <h2>You're up to date</h2>
        <p>Every reading {{ progress.beforeStart.length ? `since ${formatDay(progress.startDay, 'long')}` : 'before today' }} is ticked.</p>
      </template>

      <button v-if="progress.beforeStart.length" type="button" class="text-button" @click="progress.markAllRead(progress.beforeStart)">
        I've read everything before {{ formatDay(progress.startDay, 'long') }} too
      </button>
    </template>
  </section>
</template>

<style scoped>
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  border-bottom: 1px solid var(--line);
  color: var(--ink);
  font-weight: 700;
  text-decoration: none;
}

li a .soft { font-weight: 400; }
</style>
