import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { readingsOn } from '../data/reading-plan.js'
import { today } from '../composables/today.js'
import { RefusedError, canShare, enterName, readAlone as leaveGroup, syncGroup } from '../services/sharing.js'

const STORAGE_KEY = 'devotional-progress'
const SYNC_BATCH = 500
const SYNC_DELAY = 1500
const SYNC_INTERVAL = 30_000

const tickKey = (day, reading) => `${day}|${reading}`
const isTicked = (ticks, day, reading) => Boolean(ticks[tickKey(day, reading)]?.done)

const emptyProgress = () => ({
  ticks: {}, // "2027-01-01|2 Kings 1" -> { done, at }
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

/** Ticks of this reader and their reading group. The bookshelves don't use them, see composables/shelves.js. */
export const useProgressStore = defineStore('progress', () => {
  const saved = ref(loadSaved())
  const saveFailed = ref(false)
  const syncState = ref('idle') // idle, syncing, offline
  const syncMessage = ref('')
  const isMeeting = ref(false) // just joined, and the others are not here yet

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved.value))
      saveFailed.value = false
    } catch {
      saveFailed.value = true
    }
  }

  // ---- Ticks ----

  // The app trusts its readers: every day before today counts as read, ticked or not
  const isRead = (day, reading) => day < today.value || isTicked(saved.value.ticks, day, reading)
  const isDayRead = (day) => readingsOn(day).every(({ ref: reading }) => isRead(day, reading))
  const readByOthers = (day, reading) =>
    saved.value.others.filter(({ ticks }) => isTicked(ticks, day, reading)).map(({ name }) => name)

  function setRead(day, reading, done = true) {
    const key = tickKey(day, reading)
    saved.value.ticks[key] = { done, at: Date.now() }
    if (saved.value.group) saved.value.pending[key] = true
    save()
    syncSoon()
  }

  // ---- Sharing between phones ----

  // Everyone in the group, with how many of today's readings they ticked
  const members = computed(() => {
    const { group, ticks, others } = saved.value
    if (!group) return []
    return [{ id: group.readerId, name: `${group.name} (you)`, ticks }, ...others].map((member) => ({
      id: member.id,
      name: member.name,
      readToday: readingsOn(today.value).filter(({ ref: reading }) => isTicked(member.ticks, today.value, reading)).length,
    }))
  })

  let syncTimer
  let isReturning = false
  const isStill = ({ readerId, code }) => saved.value.group?.readerId === readerId && saved.value.group.code === code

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
        if (!isStill(group)) break // another name or group meanwhile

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
        : 'Not synced yet. Your ticks are saved on this device.'
      // The reader changed groups on another device. The name leads to the new one.
      if (error instanceof RefusedError && /no longer in the reading group/.test(error.message) && !isReturning && isStill(group)) {
        isReturning = true
        await enter(group.name, { isMe: true }).then(({ synced }) => synced).catch(() => {})
        isReturning = false
      }
    }
  }

  /**
   * The same name on another device is the same reader. Answers { taken, name } if the app should ask whether it is.
   * The ticks come after the answer, see synced.
   */
  async function enter(name, { isMe = false, code } = {}) {
    const answer = await enterName(name, isMe, code)
    if (answer.taken) return answer
    Object.assign(saved.value, {
      group: { code: answer.code, readerId: answer.reader_id, name: answer.name },
      pending: Object.fromEntries(Object.keys(saved.value.ticks).map((key) => [key, true])),
      since: null,
      others: [],
    })
    save()
    syncState.value = 'idle' // what is still on its way belongs to the earlier name or group
    isMeeting.value = Boolean(code)
    return { ...answer, synced: sync().finally(() => { isMeeting.value = false }) }
  }

  async function readAlone() {
    const { code } = await leaveGroup(saved.value.group)
    Object.assign(saved.value, { group: { ...saved.value.group, code }, since: null, others: [] })
    save()
  }

  /** For somebody else on this device. The ticks wait on the server for the name to come back. */
  async function forgetName() {
    if (Object.keys(saved.value.pending).length) await sync()
    if (Object.keys(saved.value.pending).length) return false
    saved.value = emptyProgress()
    syncState.value = 'idle'
    syncMessage.value = ''
    save()
    return true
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
    saveFailed, syncState, syncMessage, isMeeting, members, isRead, isDayRead, readByOthers, setRead, enter, readAlone, forgetName, sync,
  }
})
