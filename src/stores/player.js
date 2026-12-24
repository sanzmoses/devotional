import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { readingsOn } from '../data/reading-plan.js'
import { settings } from '../composables/settings.js'
import { today } from '../composables/today.js'
import { minutesToHear, voice } from '../composables/voice.js'
import { useProgressStore } from './progress.js'

const RATES = [1, 1.25, 1.5, 0.75]

/** Plays one day's chapters in order and ticks each one when it ends */
export const usePlayerStore = defineStore('player', () => {
  const progress = useProgressStore()
  const audio = new Audio()
  audio.preload = 'none'

  const track = ref(null) // { day, index }
  const isPlaying = ref(false)
  const isLoading = ref(false) // the reader pressed play, and the audio is on its way
  const hasPlayed = ref(false)
  const position = ref(0)
  const length = ref(0)
  const error = ref('')
  let startAt = 0 // where to start once the audio has loaded, as a share of the chapter

  const readings = computed(() => (track.value ? readingsOn(track.value.day) : []))
  const reading = computed(() => readings.value[track.value?.index])
  const nextIndex = computed(() => (readings.value.length ? (track.value.index + 1) % readings.value.length : 0))

  const isTrack = (day, index) => track.value?.day === day && track.value.index === index

  /** Choose a chapter without playing it */
  function cue(day, index) {
    if (isTrack(day, index)) return
    track.value = { day, index }
    load()
    showOnLockScreen()
  }

  function load(from = 0) {
    startAt = from
    error.value = ''
    length.value = minutesToHear(reading.value) * 60
    position.value = from * length.value
    audio.src = voice.value.url(reading.value)
    audio.defaultPlaybackRate = audio.playbackRate = settings.playbackRate
  }

  /** Go on in another voice, from about the same place in the chapter */
  function changeVoice(id) {
    const wasPlaying = isPlaying.value
    settings.voice = id
    load(audio.ended ? 0 : position.value / length.value)
    if (wasPlaying) play()
  }

  async function play(day = track.value.day, index = track.value.index) {
    cue(day, index)
    error.value = ''
    if (audio.error) audio.load()
    try {
      await audio.play()
    } catch (problem) {
      if (problem.name !== 'AbortError') error.value = 'Audio could not start. Check your connection, or choose another voice.'
    }
  }

  const pause = () => audio.pause()
  const toggle = () => (isPlaying.value ? pause() : play())

  function seek(seconds) {
    position.value = Math.max(0, Math.min(length.value, seconds))
    if (audio.readyState) audio.currentTime = position.value
    else startAt = position.value / length.value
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

  audio.addEventListener('play', () => { isPlaying.value = hasPlayed.value = true })
  audio.addEventListener('pause', () => { isPlaying.value = isLoading.value = false })
  audio.addEventListener('waiting', () => { isLoading.value = true })
  audio.addEventListener('playing', () => { isLoading.value = false })
  audio.addEventListener('loadedmetadata', () => {
    if (startAt) seek(startAt * length.value)
    startAt = 0
  })
  audio.addEventListener('timeupdate', () => { if (audio.readyState) position.value = audio.currentTime })
  audio.addEventListener('durationchange', () => { if (Number.isFinite(audio.duration)) length.value = audio.duration })
  audio.addEventListener('error', () => {
    isPlaying.value = isLoading.value = false
    error.value = 'Audio could not load. Check your connection, or choose another voice.'
  })
  audio.addEventListener('ended', () => {
    progress.setRead(track.value.day, reading.value.ref)
    if (nextIndex.value > track.value.index) play(track.value.day, nextIndex.value)
  })

  // A page left open overnight starts the new day without yesterday's chapter
  watch(today, () => {
    if (isPlaying.value) return
    track.value = null
    hasPlayed.value = false
  })

  return { track, reading, isPlaying, isLoading, hasPlayed, position, length, error, isTrack, cue, play, pause, toggle, seek, next, changeRate, changeVoice }
})
