// Counts visits for the admin page: what a reader opens and for how long.
// The settings panel tells readers about it, and they can switch it off there.
import { computed, watch } from 'vue'
import { readingsOn } from '../data/reading-plan.js'
import { RefusedError, call, hasServer } from '../services/supabase.js'
import { usePlayerStore } from '../stores/player.js'
import { useProgressStore } from '../stores/progress.js'
import { openBook } from './book-details.js'
import { browser, device } from './device.js'
import { settings } from './settings.js'
import { voice } from './voice.js'

const STORAGE_KEY = 'devotional-visits'
const BEAT = 5_000
const SEND_EVERY = 6 // beats
const AWAY_AFTER = 5 * 60_000 // without a touch, the reader has probably left
const NEW_VISIT_AFTER = 30 * 60_000
const KEPT_VISITS = 10 // while there is no connection
const SENT_AT_ONCE = 100

const emptyRecord = () => ({ id: crypto.randomUUID(), visits: [] })

function loadRecord() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? emptyRecord()
  } catch {
    return emptyRecord()
  }
}

export function recordVisits(router) {
  // A robot is not a reader, and phones from before 2022 have no randomUUID
  if (!hasServer || navigator.webdriver || !crypto.randomUUID) return

  const player = usePlayerStore()
  const progress = useProgressStore()
  let record = loadRecord()
  let cameFrom = document.referrer && new URL(document.referrer).host
  if (cameFrom === location.host) cameFrom = ''

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
    } catch {
      // The visit is then only as long as this page stays open
    }
  }

  // Somebody else on this device is another visitor. The visits of a reader with no name yet are theirs once they enter it.
  const readerName = () => progress.group?.name.toLowerCase()
  record.name ??= readerName()
  watch(readerName, (name) => {
    if (!name) return send()
    if (record.name && record.name !== name) record = emptyRecord()
    record.name = name
    save()
  })

  // ---- What happens in a visit ----

  function currentVisit() {
    const now = Date.now()
    let visit = record.visits.at(-1)
    if (!visit || now - visit.last > NEW_VISIT_AFTER) {
      visit = { id: crypto.randomUUID(), start: now, seconds: 0, from: cameFrom, activity: [] }
      cameFrom = '' // the next visit in this window did not come from there
      record.visits = [...record.visits, visit].slice(-KEPT_VISITS)
    }
    visit.last = now
    return visit
  }

  function note(kind, item, seconds = 0) {
    if (!settings.countVisits) return
    const { activity } = currentVisit()
    let entry = activity.find((other) => other.kind === kind && other.item === item)
    if (!entry) {
      entry = { kind, item, at: Date.now(), seconds: 0 }
      activity.push(entry)
    }
    entry.seconds += seconds
  }

  const openPage = computed(() => {
    if (openBook.value) return ['notes', openBook.value]
    const { name, params } = router.currentRoute.value
    if (name === 'read') return ['read', readingsOn(params.day)[params.index].ref]
    return name === 'today' || name === 'journey' ? [name, ''] : null
  })

  // A sleeping computer does not read, and a clock can be set back
  const secondsSince = (time, most) => Math.max(0, Math.min(most, (Date.now() - time) / 1000))

  let lastBeat = Date.now()
  let lastTouch = lastBeat
  let isShown = !document.hidden
  const isHere = () => isShown && Date.now() - lastTouch < AWAY_AFTER

  // Adds the time since the last beat to the page that was open
  function beat(page = openPage.value) {
    const seconds = secondsSince(lastBeat, 2 * BEAT / 1000)
    lastBeat = Date.now()
    if (!page || !isHere() || !settings.countVisits) return
    note(...page, seconds)
    currentVisit().seconds += seconds
  }

  watch(openPage, (page, previous) => {
    if (previous) beat(previous)
    if (page) note(...page)
  }, { immediate: true })

  // Listening goes on while the phone is locked. Skipping ahead is not listening, so the clock limits it.
  let heard = {}
  watch(() => player.position, (position) => {
    const { reading } = player
    if (player.isPlaying && reading === heard.reading && position > heard.position) {
      const seconds = secondsSince(heard.at, (position - heard.position) / settings.playbackRate)
      note('listen', reading.ref, seconds)
      if (settings.countVisits && !isHere()) currentVisit().seconds += seconds
    }
    heard = { reading, position, at: Date.now() }
  }, { flush: 'sync' })

  progress.$onAction(({ name, args: [, reading, done] }) => {
    if (name === 'setRead' && done !== false) note('tick', reading)
  })

  // ---- Sending ----

  const isUnsent = ({ seconds, sent }) => Math.round(seconds) !== sent

  const visitor = () => ({
    id: record.id,
    reader: progress.group?.readerId,
    code: progress.group?.code,
    device,
    browser,
    language: navigator.language,
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    theme: settings.theme,
    voice: voice.value.name,
  })

  async function sendVisit(visit) {
    const unsent = visit.activity.filter(isUnsent).slice(0, SENT_AT_ONCE)
    if (!unsent.length && !isUnsent(visit)) return
    const seconds = Math.round(visit.seconds)
    const activity = unsent.map(({ kind, item, at, seconds }) => ({ kind, item, at: new Date(at).toISOString(), seconds: Math.round(seconds) }))

    await call('record', {
      p_visitor: visitor(),
      p_visit: { id: visit.id, start: new Date(visit.start).toISOString(), last: new Date(visit.last).toISOString(), seconds, from: visit.from },
      p_activity: activity,
    }, { keepalive: true })

    visit.sent = seconds
    unsent.forEach((entry, index) => { entry.sent = activity[index].seconds })
  }

  let isSending = false
  async function send() {
    if (!settings.countVisits) return
    save()
    if (isSending) return
    isSending = true
    const { visits } = record
    const done = new Set()
    try {
      for (const visit of visits) {
        let isRefused = false
        try {
          await sendVisit(visit)
        } catch (error) {
          isRefused = error instanceof RefusedError || error.status === 400
          if (!isRefused) break // no connection, so everything waits
        }
        // What the server refuses once, it will refuse again
        if (visit !== visits.at(-1) && (isRefused || !visit.activity.some(isUnsent))) done.add(visit)
      }
    } finally {
      isSending = false
    }
    if (!settings.countVisits) return // switched off meanwhile
    record.visits = record.visits.filter((visit) => !done.has(visit))
    save()
  }

  // ---- When ----

  let beats = 0
  setInterval(() => {
    beat()
    beats += 1
    if (beats % SEND_EVERY === 0) send()
  }, BEAT)
  setTimeout(send, 3_000)

  for (const type of ['pointerdown', 'keydown', 'scroll']) {
    window.addEventListener(type, () => { lastTouch = Date.now() }, { capture: true, passive: true })
  }

  document.addEventListener('visibilitychange', () => {
    beat()
    isShown = !document.hidden
    if (isShown) lastTouch = Date.now()
    else send()
  })

  watch(() => settings.countVisits, (isOn) => {
    if (isOn) return
    record = emptyRecord()
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Nothing was kept
    }
  })
}
