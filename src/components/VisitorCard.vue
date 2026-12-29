<script setup>
import { computed, ref, watch } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { ago, clock, count, duration, longDay } from '../composables/visit-stats.js'
import { loadPerson } from '../services/admin.js'

const PAGE = 20 // visits in one answer, see supabase/devotional_visits.sql

const props = defineProps({
  person: { type: Object, required: true },
})

const isOpen = ref(false)
const visits = ref([])
const isLoading = ref(false)
const hasFailed = ref(false)
const hasMore = ref(false)

const name = computed(() => props.person.name ?? `Visitor ${props.person.id.slice(0, 4)}`)

const DID = {
  today: () => 'Opened Today',
  journey: () => 'Opened Journey',
  read: (item) => `Read ${item}`,
  listen: (item) => `Listened to ${item}`,
  notes: (item) => `Opened the notes on ${item}`,
  tick: (item) => `Ticked ${item}`,
}

async function load(before) {
  isLoading.value = true
  hasFailed.value = false
  try {
    const answer = await loadPerson(props.person.id, before)
    visits.value = before ? [...visits.value, ...answer] : answer
    hasMore.value = answer.length === PAGE
  } catch {
    hasFailed.value = true
  } finally {
    isLoading.value = false
  }
}

function toggle() {
  isOpen.value = !isOpen.value
  if (isOpen.value) load()
}

// The page asked for the newest numbers, so an open list needs them too
watch(() => props.person, (person, old) => {
  if (isOpen.value && person.last_at !== old.last_at) load()
})
</script>

<template>
  <li>
    <button type="button" class="person" :aria-expanded="isOpen" @click="toggle">
      <span class="name" :class="{ unnamed: !person.name }">{{ name }}</span>
      <span class="seen" :class="{ now: ago(person.last_at) === 'Here now' }">{{ ago(person.last_at) }}</span>
      <span class="soft small">{{ count(person.visits, 'visit') }}, {{ duration(person.seconds) }}, {{ count(person.chapters, 'chapter') }}</span>
      <ChevronDown class="arrow" :size="20" aria-hidden="true" />
    </button>

    <div v-if="isOpen" class="visits">
      <dl>
        <div><dt>Devices</dt><dd v-for="device in person.devices" :key="device">{{ device }}</dd></div>
        <div><dt>First visit</dt><dd>{{ longDay(person.first_at) }}</dd></div>
        <div v-if="person.zone"><dt>Time zone</dt><dd>{{ person.zone.replaceAll('_', ' ') }}</dd></div>
        <div v-if="person.language"><dt>Language</dt><dd>{{ person.language }}</dd></div>
        <div><dt>Listened</dt><dd>{{ duration(person.heard) }}</dd></div>
        <div><dt>Ticked</dt><dd>{{ count(person.ticks, 'reading') }}</dd></div>
      </dl>

      <article v-for="visit in visits" :key="visit.id">
        <h3>{{ longDay(visit.started_at) }}, {{ clock(visit.started_at) }}</h3>
        <p class="soft small">{{ duration(visit.seconds) }} on {{ visit.device }}, {{ visit.browser }}<template v-if="visit.came_from">, from {{ visit.came_from }}</template></p>
        <ol>
          <li v-for="{ kind, item, at, seconds } in visit.activity" :key="kind + item">
            <time>{{ clock(at) }}</time><span>{{ DID[kind](item) }}</span><span v-if="seconds" class="soft">{{ duration(seconds) }}</span>
          </li>
        </ol>
      </article>

      <p v-if="hasFailed" role="alert">Could not load the visits. <button type="button" class="text-button" @click="load(visits.at(-1)?.started_at)">Try again</button></p>
      <p v-else-if="isLoading && !visits.length" class="soft" role="status">Loading the visits</p>
      <button v-else-if="hasMore" type="button" class="text-button" :disabled="isLoading" @click="load(visits.at(-1).started_at)">Show earlier visits</button>
    </div>
  </li>
</template>

<style scoped>
.person {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 20px;
  align-items: center;
  gap: 2px 10px;
  width: 100%;
  min-height: 64px;
  padding: 10px 0;
  text-align: left;
}

.name { font-size: 19px; font-weight: 700; line-height: 1.25; overflow-wrap: anywhere; }
.unnamed { font-weight: 400; }
.seen { font-size: 15px; }
.now { padding: 1px 9px; border-radius: 99px; background: var(--action); color: var(--on-action); font-weight: 700; }
.person .soft { grid-row: 2; grid-column: 1 / 3; }
.arrow { grid-row: 1 / 3; grid-column: 3; color: var(--soft); transition: transform 0.2s; }
[aria-expanded='true'] .arrow { transform: rotate(180deg); }

.visits { display: grid; gap: 18px; padding: 4px 0 20px; }

dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));
  gap: 10px 14px;
  margin: 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--tint);
  font-size: 15px;
  line-height: 1.35;
}

dt { color: var(--soft); }
dd { margin: 0; overflow-wrap: anywhere; }

h3 { font-size: 17px; line-height: 1.3; }

ol { margin: 6px 0 0; padding: 0; list-style: none; }

ol li {
  display: grid;
  grid-template-columns: 66px auto 1fr;
  gap: 10px;
  padding: 3px 0;
  font-size: 15px;
  line-height: 1.4;
}

time { color: var(--soft); }

@media (hover: hover) {
  .person:hover .name { text-decoration: underline; }
}

@media (prefers-reduced-motion: reduce) {
  .arrow { transition: none; }
}
</style>
