import { computed } from 'vue'
import { VOICES } from '../data/voices.js'
import { settings } from './settings.js'

/** The voice this reader chose, or else the first one */
export const voice = computed(() => VOICES.find(({ id }) => id === settings.voice) ?? VOICES[0])

/** How long this voice takes to read a chapter */
export const minutesToHear = ({ words }) => Math.max(1, Math.round(words / voice.value.wordsPerMinute))
