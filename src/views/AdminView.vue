<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import AdminDevices from '../components/AdminDevices.vue'
import AdminSignIn from '../components/AdminSignIn.vue'
import RankList from '../components/RankList.vue'
import VisitBars from '../components/VisitBars.vue'
import VisitorCard from '../components/VisitorCard.vue'
import { RANGES, barsByDay, barsByHour, count, duration, longDay, rangeStart } from '../composables/visit-stats.js'
import { THEMES } from '../composables/theme.js'
import { decide, isAllowed, loadDevices, loadOverview, removeThisDevice } from '../services/admin.js'
import { RefusedError } from '../services/supabase.js'

const LOOK_EVERY = 10_000

const rangeId = ref('week')
const overview = ref(null) // with the range it is for
const isLoading = ref(false)
const problem = ref('')
const refusal = ref('')
const devices = ref(null) // { asking, allowed }

async function load() {
  if (!isAllowed.value) return
  const range = RANGES.find(({ id }) => id === rangeId.value)
  isLoading.value = true
  problem.value = ''
  try {
    const answer = await loadOverview(rangeStart(range))
    if (range.id === rangeId.value) overview.value = { ...answer, range }
  } catch (error) {
    if (error instanceof RefusedError) refusal.value = error.message
    else problem.value = 'Could not load the visits. Check your connection.'
  } finally {
    if (range.id === rangeId.value) isLoading.value = false
  }
}

// Another device may ask at any moment to open this page too
async function look() {
  if (isAllowed.value && !document.hidden) devices.value = await loadDevices().catch(() => devices.value)
}

async function answer({ id, device, browser }, allow) {
  if (!allow && devices.value.allowed.some((row) => row.id === id) && !window.confirm(`Remove ${device}, ${browser}? It can ask again.`)) return
  problem.value = ''
  try {
    devices.value = await decide(id, allow)
  } catch (error) {
    problem.value = error instanceof RefusedError ? error.message : 'Could not reach the server. Please try again.'
    look()
  }
}

async function leave() {
  if (!window.confirm('Close this page on this device? To open it again, ask from another device or use email.')) return
  await removeThisDevice().catch(() => { problem.value = 'Could not reach the server. Please try again.' })
}

watch(rangeId, load)
watch(isAllowed, (isIn) => {
  overview.value = devices.value = null
  if (isIn) refusal.value = ''
  load()
  look()
}, { immediate: true })

const loadWhenShown = () => {
  if (document.hidden) return
  load()
  look()
}
document.addEventListener('visibilitychange', loadWhenShown)
const timer = setInterval(look, LOOK_EVERY)
onUnmounted(() => {
  document.removeEventListener('visibilitychange', loadWhenShown)
  clearInterval(timer)
})

const isOneDay = computed(() => overview.value.range.days === 1)
const byDay = computed(() => barsByDay(overview.value.range, overview.value))
const byHour = computed(() => barsByHour(overview.value.hours))

const tiles = computed(() => {
  const { people, visits, seconds, heard } = overview.value.totals
  return [
    { name: people === 1 ? 'Person' : 'People', value: people.toLocaleString('en-US') },
    { name: visits === 1 ? 'Visit' : 'Visits', value: visits.toLocaleString('en-US') },
    { name: 'In the app', value: duration(seconds) },
    { name: 'Listening', value: duration(heard) },
  ]
})

const chapters = computed(() => overview.value.chapters.map(({ item, people, read, heard }) => (
  { name: item, amount: read + heard, value: `${count(people, 'person', 'people')}, ${duration(read + heard)}` })))

const lists = computed(() => {
  const { notes, devices, themes, voices, sites } = overview.value
  const onDevices = ({ name, devices: amount }) => ({ name, amount, value: count(amount, 'device') })
  const visited = (name, visits) => ({ name, amount: visits, value: count(visits, 'visit') })
  return [
    { title: 'Book notes', rows: notes.map(({ item, people }) => ({ name: item, amount: people, value: count(people, 'person', 'people') })) },
    { title: 'Devices', rows: devices.map(({ device, browser, visits }) => visited(`${device}, ${browser}`, visits)) },
    { title: 'Came from', rows: sites.map(({ site, visits }) => visited(site, visits)) },
    { title: 'Themes', rows: themes.map((row) => onDevices({ ...row, name: THEMES.find(({ id }) => id === row.name)?.name ?? row.name })) },
    { title: 'Voices', rows: voices.map(onDevices) },
  ].filter(({ rows }) => rows.length)
})
</script>

<template>
  <main class="page">
    <AdminSignIn v-if="!isAllowed" :refusal="refusal" />

    <template v-else>
      <div class="top">
        <h1>Visits</h1>
        <button type="button" class="text-button" @click="leave">Sign out</button>
        <fieldset class="ranges">
          <legend class="unseen">Show</legend>
          <label v-for="range in RANGES" :key="range.id">
            <input v-model="rangeId" type="radio" name="range" :value="range.id"><span>{{ range.name }}</span>
          </label>
        </fieldset>
      </div>

      <AdminDevices v-if="devices?.asking.length" class="asking" :devices="devices.asking" is-asking @decide="answer" />
      <p v-if="problem" role="alert">{{ problem }} <button type="button" class="text-button" @click="problem = ''; load()">Try again</button></p>

      <div v-if="overview" class="numbers" :class="{ old: isLoading }" :aria-busy="isLoading">
        <p v-if="!overview.since" class="box">No visits yet. They show here from the moment readers open this version of the app.</p>
        <template v-else>
          <dl class="tiles">
            <div v-for="{ name, value } in tiles" :key="name" class="box"><dt>{{ name }}</dt><dd>{{ value }}</dd></div>
          </dl>

          <div class="main">
            <VisitBars v-if="isOneDay" title="Visits by hour" :bars="byHour" />
            <VisitBars v-else :title="`Visits by ${byDay.step}`" :bars="byDay.bars" />

            <section>
              <h2>Who visited</h2>
              <ul v-if="overview.people.length">
                <VisitorCard v-for="person in overview.people" :key="person.id" :person="person" />
              </ul>
              <p v-else class="soft">Nobody yet in this time.</p>
              <p class="soft small">A name shows for people who entered one. Counting started on {{ longDay(overview.since) }}.</p>
            </section>
          </div>

          <div class="side">
            <VisitBars v-if="!isOneDay" class="box" title="Time of day" :bars="byHour" />
            <RankList v-if="chapters.length" title="Chapters" :rows="chapters" />
          </div>

          <div class="lists"><RankList v-for="{ title, rows } in lists" :key="title" :title="title" :rows="rows" /></div>
        </template>
      </div>

      <div v-else-if="!problem" class="numbers skeleton" role="status" aria-label="Loading the visits">
        <div class="tiles"><i v-for="tile in 4" :key="tile" class="bone"></i></div>
        <i class="bone tall"></i>
      </div>

      <AdminDevices v-if="devices?.allowed.length" class="doors" :devices="devices.allowed" @decide="answer" />
    </template>
  </main>
</template>

<style scoped>
.top {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 12px;
}

.ranges {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 3px;
  margin: 0;
  padding: 3px;
  border: 0;
  border-radius: 12px;
  background: var(--tint);
}

.ranges label { position: relative; }

/* The real choice lies invisibly over its name, so the arrow keys work */
.ranges input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.ranges span {
  display: grid;
  place-items: center;
  min-height: 44px;
  padding: 0 12px;
  border-radius: 9px;
  font-size: 16px;
}

.ranges input:checked + span { background: var(--action); color: var(--on-action); font-weight: 700; }
[data-input='keyboard'] .ranges input:focus-visible + span { outline: 3px solid var(--gold); outline-offset: 1px; }

.asking { margin-top: 18px; }
.doors { margin-top: 16px; }

.numbers { display: grid; gap: 28px; margin-top: 18px; transition: opacity 0.2s; }
.old { opacity: 0.55; }

.tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 0; }
.tiles .box { gap: 2px; padding: 13px 16px 14px; }
.tiles .bone { height: 82px; border-radius: 14px; }
.tall { height: 230px; border-radius: 14px; }

dt { color: var(--soft); font-size: 16px; }
dd { margin: 0; font-size: 28px; font-weight: 700; line-height: 1.15; }

.main, .side, .lists { display: grid; align-content: start; gap: 28px; }
.side, .lists { gap: 16px; }
.lists { margin-top: -12px; } /* as close as the boxes above */

ul { margin: 6px 0 12px; padding: 0; list-style: none; }
ul > :deep(li) { border-bottom: 1px solid var(--line); }

@media (min-width: 1000px) {
  .page { width: 100%; max-width: 1360px; margin: 0 auto; }

  .top { grid-template-columns: 1fr auto auto; gap: 24px; }
  .ranges { grid-column: 2; grid-row: 1; }

  .numbers { grid-template-columns: minmax(0, 1fr) clamp(330px, 30vw, 420px); gap: 32px 48px; }
  .tiles { grid-column: 1 / -1; grid-template-columns: repeat(4, 1fr); gap: 16px; }
  .tiles .box { padding: 18px 22px; }
  dd { font-size: 34px; }
  .asking, .doors { max-width: 560px; }
  .lists { grid-column: 1 / -1; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); margin: 0; }
}
</style>
