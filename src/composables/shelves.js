import { computed } from 'vue'
import { testamentProgress } from '../data/reading-plan.js'
import { today } from './today.js'

// The bookshelves follow the calendar: every reading from the start of the plan until today counts as read.
// Ticks do not change them.
export const shelves = computed(() => ({
  OT: testamentProgress('OT', today.value),
  NT: testamentProgress('NT', today.value),
}))
