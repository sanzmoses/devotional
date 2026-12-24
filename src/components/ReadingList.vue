<script setup>
import { computed } from 'vue'
import { Check } from 'lucide-vue-next'
import { readingsOn } from '../data/reading-plan.js'
import { today } from '../composables/today.js'
import { minutesToHear } from '../composables/voice.js'
import { useProgressStore } from '../stores/progress.js'

const POETRY_AND_PROPHETS = new Set([
  'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Songs', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel',
  'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
])

const props = defineProps({
  day: { type: String, required: true },
  current: { type: Number, default: -1 }, // the reading that is open beside the list
})

const progress = useProgressStore()
const readings = computed(() => readingsOn(props.day))

const readCount = computed(() => readings.value.filter(({ ref }) => progress.isRead(props.day, ref)).length)
const summary = computed(() => {
  const total = readings.value.length
  if (readCount.value === total) return total === 1 ? 'Read' : 'All read'
  return total === 1 ? 'One reading' : `${readCount.value} of ${total} read`
})

const ribbon = ({ testament, book }) =>
  testament === 'NT' ? 'var(--gold)' : POETRY_AND_PROPHETS.has(book) ? 'var(--blue)' : 'var(--red)'

const names = (list) => new Intl.ListFormat('en', { type: 'conjunction' }).format(list)
</script>

<template>
  <p class="soft summary">{{ summary }}</p>
  <ul class="readings">
    <li v-for="(reading, index) in readings" :key="reading.ref" :class="{ current: index === current }">
      <svg viewBox="0 0 22 52" aria-hidden="true"><path d="M0 0h22v52l-11-9-11 9z" :fill="ribbon(reading)" /></svg>
      <RouterLink :to="`/read/${day}/${index}`" :aria-current="index === current ? 'page' : undefined">
        <b>{{ reading.label }}</b>
        <span>About {{ minutesToHear(reading) }} min to hear{{ reading.verses ? ', full chapter' : '' }}</span>
        <span v-if="progress.readByOthers(day, reading.ref).length">{{ names(progress.readByOthers(day, reading.ref)) }} read this</span>
      </RouterLink>
      <button
        type="button"
        class="tick"
        :disabled="day < today"
        :aria-pressed="progress.isRead(day, reading.ref)"
        :aria-label="`Mark ${reading.label} as read`"
        @click="progress.setRead(day, reading.ref, !progress.isRead(day, reading.ref))"
      >
        <i><Check :size="18" :stroke-width="3" aria-hidden="true" /></i>
      </button>
    </li>
  </ul>
</template>

<style scoped>
.readings { margin: 0; padding: 0; list-style: none; }

.readings li {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) 48px;
  gap: 14px;
  align-items: center;
  border-bottom: 1px solid var(--line);
}

.readings li.current { background: var(--tint); }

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
.tick:disabled { opacity: 1; } /* a past day: read, and not faded */

@media (hover: hover) {
  .readings a:hover b { color: var(--action); }
  .tick:not(:disabled):hover i { border-color: var(--action); }
}
</style>
