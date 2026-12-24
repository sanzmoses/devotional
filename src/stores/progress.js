import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { FIRST_DAY, addDays, readingsOn, testamentProgress } from '../data/reading-plan.js'
import { today } from '../composables/today.js'
import { RefusedError, canShare, joinGroup, startGroup, syncGroup } from '../services/sharing.js'

const STORAGE_KEY = 'devotional-progress'
const SYNC_BATCH = 500
const SYNC_DELAY = 1500
const SYNC_INTERVAL = 30_000

const tickKey = (day, reading) => `${day}|${reading}`

const readRefs = (ticks) =>
  new Set(Object.entries(ticks).filter(([, tick]) => tick.done).map(([key]) => key.split('|')[1]))

const emptyProgress = () => ({
  ticks: {}, // "2027-01-01|2 Kings 1" -> { done, at }
  introSeen: false,
  group: null, // { code, readerId, name }
  pending: {}, // tick keys that still have to be sent
  since: null, // server time of the last sync
  others: [], // other readers in the group: { id, name, ticks }
})

function loadSaved() {
  try {
    return { ...emptyProgress(), ...JSON.parse(localStorage.getItem(STORAGE_KEY)) }
  } catch {
    return emptyProgress()
  }
}

export const useProgressStore = defineStore('progress', () => {
  const saved = ref(loadSaved())
  const saveFailed = ref(false)
  const lastBulk = ref([]) // keys ticked by the last "mark all", so it can be undone
  const syncState = ref('idle') // idle, syncing, offline
  const syncMessage = ref('')

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved.value))
      saveFailed.value = false
    } catch {
      saveFailed.value = true
    }
  }

  // ---- Ticks ----

  const isRead = (day, reading) => Boolean(saved.value.ticks[tickKey(day, reading)]?.done)
  const isDayRead = (day) => readingsOn(day).every(({ ref: reading }) => isRead(day, reading))
  const readByOthers = (day, reading) =>
    saved.value.others.filter(({ ticks }) => ticks[tickKey(day, reading)]?.done).map(({ name }) => name)

  function setTicks(keys, done) {
    for (const key of keys) {
      saved.value.ticks[key] = { done, at: Date.now() }
      if (saved.value.group) saved.value.pending[key] = true
    }
    save()
    syncSoon()
  }

  function setRead(day, reading, done = true) {
    lastBulk.value = []
    setTicks([tickKey(day, reading)], done)
  }

  const shelves = computed(() => {
    const refs = readRefs(saved.value.ticks)
    return { OT: testamentProgress('OT', refs), NT: testamentProgress('NT', refs) }
  })

  const othersProgress = computed(() => saved.value.others.map(({ id, name, ticks }) => {
    const refs = readRefs(ticks)
    return { id, name, OT: testamentProgress('OT', refs), NT: testamentProgress('NT', refs) }
  }))

  // ---- Catching up ----

  // The first day this reader ticked, or today if they have no earlier ticks
  const startDay = computed(() => {
    const firstTicked = Object.entries(saved.value.ticks)
      .filter(([, { done }]) => done)
      .map(([key]) => key.split('|')[0])
      .sort()[0]
    return firstTicked < today.value ? firstTicked : today.value
  })

  // Ask whether this reader already followed the plan, until they answer or have earlier ticks
  const needsIntro = computed(() =>
    !saved.value.introSeen && startDay.value === today.value && today.value > FIRST_DAY)

  const unreadBetween = (from, until) => {
    const unread = []
    for (let day = from; day < until; day = addDays(day, 1)) {
      readingsOn(day).forEach((reading, index) => {
        if (!isRead(day, reading.ref)) unread.push({ day, index, reading })
      })
    }
    return unread
  }

  // Readings to catch up on, and what the plan assigned before this reader started
  const missed = computed(() => unreadBetween(startDay.value, today.value))
  const beforeStart = computed(() => unreadBetween(FIRST_DAY, startDay.value))

  /** Tick a list from "missed" or "beforeStart". undoBulk() takes it back. */
  function markAllRead(list) {
    const keys = list.map(({ day, reading }) => tickKey(day, reading.ref))
    saved.value.introSeen = true
    setTicks(keys, true)
    lastBulk.value = keys
  }

  function undoBulk() {
    setTicks(lastBulk.value, false)
    lastBulk.value = []
  }

  function skipIntro() {
    saved.value.introSeen = true
    save()
  }

  // ---- Sharing between phones ----

  let syncTimer
  function syncSoon() {
    if (!canShare || !saved.value.group) return
    clearTimeout(syncTimer)
    syncTimer = setTimeout(sync, SYNC_DELAY)
  }

  function receive({ now, readers, ticks }) {
    const { group, pending, others } = saved.value

    saved.value.others = readers
      .filter(({ id }) => id !== group.readerId)
      .map(({ id, name }) => ({ id, name, ticks: others.find((other) => other.id === id)?.ticks ?? {} }))

    for (const { reader, day, reading, done, at } of ticks) {
      const key = tickKey(day, reading)
      const tick = { done, at: Date.parse(at) }
      if (reader !== group.readerId) {
        const other = saved.value.others.find(({ id }) => id === reader)
        if (other) other.ticks[key] = tick
      } else if (!pending[key]) {
        saved.value.ticks[key] = tick // the server already kept the newest change
      }
    }
    saved.value.since = now
  }

  async function sync() {
    if (!canShare || !saved.value.group || syncState.value === 'syncing') return
    clearTimeout(syncTimer)
    syncState.value = 'syncing'
    const { group } = saved.value

    try {
      do {
        const sent = Object.keys(saved.value.pending).slice(0, SYNC_BATCH)
          .map((key) => ({ key, ...saved.value.ticks[key] }))
        const changes = sent.map(({ key, done, at }) => {
          const [day, reading] = key.split('|')
          return { day, reading, done, at: new Date(at).toISOString() }
        })
        const result = await syncGroup(group, changes, saved.value.since)
        if (saved.value.group?.readerId !== group.readerId) break // left the group meanwhile

        for (const { key, at } of sent) {
          if (saved.value.ticks[key].at === at) delete saved.value.pending[key]
        }
        receive(result)
        save()
      } while (Object.keys(saved.value.pending).length)

      syncState.value = 'idle'
      syncMessage.value = ''
    } catch (error) {
      syncState.value = 'offline'
      syncMessage.value = error instanceof RefusedError
        ? error.message
        : 'Not synced yet. Your ticks are saved on this phone.'
    }
  }

  async function enterGroup(request, name) {
    const { code, reader_id: readerId } = await request
    Object.assign(saved.value, {
      group: { code, readerId, name },
      pending: Object.fromEntries(Object.keys(saved.value.ticks).map((key) => [key, true])),
      since: null,
      others: [],
    })
    save()
    await sync()
  }

  const start = (name) => enterGroup(startGroup(name), name)
  const join = (code, name) => enterGroup(joinGroup(code, name), name)

  function leave() {
    Object.assign(saved.value, { group: null, pending: {}, since: null, others: [] })
    syncState.value = 'idle'
    syncMessage.value = ''
    save()
  }

  // Another tab changed the ticks
  window.addEventListener('storage', ({ key }) => {
    if (key === STORAGE_KEY) saved.value = loadSaved()
  })
  window.addEventListener('online', sync)
  // Send what is left when the reader puts the phone away, and look for others' ticks while it is open
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || Object.keys(saved.value.pending).length) sync()
  })
  setInterval(() => {
    if (!document.hidden) sync()
  }, SYNC_INTERVAL)
  sync()

  return {
    group: computed(() => saved.value.group),
    saveFailed, syncState, syncMessage, lastBulk, shelves, othersProgress, startDay, needsIntro, missed, beforeStart,
    isRead, isDayRead, readByOthers, setRead, markAllRead, undoBulk, skipIntro, start, join, leave, sync,
  }
})
