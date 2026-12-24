import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { readingsOn } from '../data/reading-plan.js'
import { audioUrl } from '../services/bible.js'
import { settings } from '../composables/settings.js'
import { today } from '../composables/today.js'
import { useProgressStore } from './progress.js'

const RATES = [1, 1.25, 1.5, 0.75]

/** Plays one day's chapters in order and ticks each one when it ends */
export const usePlayerStore = defineStore('player', () => {
  const progress = useProgressStore()
  const audio = new Audio()
  audio.preload = 'none'

  const track = ref(null) // { day, index }
  const isPlaying = ref(false)
  const position = ref(0)
  const length = ref(0)
  const error = ref('')
  let startAt = 0 // a position chosen before the audio has loaded

  const readings = computed(() => (track.value ? readingsOn(track.value.day) : []))
  const reading = computed(() => readings.value[track.value?.index])
  const nextIndex = computed(() => (readings.value.length ? (track.value.index + 1) % readings.value.length : 0))

  const isTrack = (day, index) => track.value?.day === day && track.value.index === index

  /** Choose a chapter without playing it */
  function cue(day, index) {
    if (isTrack(day, index)) return
    track.value = { day, index }
    error.value = ''
    position.value = 0
    startAt = 0
    length.value = reading.value.minutes * 60
    audio.src = audioUrl(reading.value)
    audio.defaultPlaybackRate = audio.playbackRate = settings.playbackRate
    showOnLockScreen()
  }

  async function play(day = track.value.day, index = track.value.index) {
    cue(day, index)
    error.value = ''
    if (audio.error) audio.load()
    try {
      await audio.play()
    } catch (problem) {
      if (problem.name !== 'AbortError') error.value = 'Audio could not start. Check your connection.'
    }
  }

  const pause = () => audio.pause()
  const toggle = () => (isPlaying.value ? pause() : play())

  function seek(seconds) {
    position.value = Math.max(0, Math.min(length.value, seconds))
    if (audio.readyState) audio.currentTime = position.value
    else startAt = position.value
  }

  function next() {
    const wasPlaying = isPlaying.value
    cue(track.value.day, nextIndex.value)
    if (wasPlaying) play()
  }

  function changeRate() {
    settings.playbackRate = RATES[(RATES.indexOf(settings.playbackRate) + 1) % RATES.length]
    audio.defaultPlaybackRate = audio.playbackRate = settings.playbackRate
  }

  function showOnLockScreen() {
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: reading.value.chapterLabel,
      artist: 'Daily Devotional',
      album: 'Berean Standard Bible',
    })
  }

  if ('mediaSession' in navigator) {
    const handlers = {
      play: () => play(),
      pause,
      nexttrack: next,
      seekbackward: () => seek(position.value - 15),
      seekforward: () => seek(position.value + 15),
    }
    for (const [action, handler] of Object.entries(handlers)) {
      try {
        navigator.mediaSession.setActionHandler(action, handler)
      } catch {
        // Older browsers do not know every action
      }
    }
  }

  audio.addEventListener('play', () => { isPlaying.value = true })
  audio.addEventListener('pause', () => { isPlaying.value = false })
  audio.addEventListener('loadedmetadata', () => {
    if (startAt) audio.currentTime = startAt
    startAt = 0
  })
  audio.addEventListener('timeupdate', () => { position.value = audio.currentTime })
  audio.addEventListener('durationchange', () => { if (Number.isFinite(audio.duration)) length.value = audio.duration })
  audio.addEventListener('error', () => {
    isPlaying.value = false
    error.value = 'Audio could not load. Check your connection.'
  })
  audio.addEventListener('ended', () => {
    progress.setRead(track.value.day, reading.value.ref)
    if (nextIndex.value > track.value.index) play(track.value.day, nextIndex.value)
  })

  // A page left open overnight starts the new day without yesterday's chapter
  watch(today, () => {
    if (!isPlaying.value) track.value = null
  })

  return { track, reading, isPlaying, position, length, error, isTrack, cue, play, pause, toggle, seek, next, changeRate }
})
