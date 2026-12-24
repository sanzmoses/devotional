import { ref } from 'vue'
import { dayKey } from '../data/reading-plan.js'

// Today's day key. Phones keep the app open overnight, so check again whenever it is shown.
export const today = ref(dayKey(new Date()))

const refresh = () => {
  today.value = dayKey(new Date())
}

document.addEventListener('visibilitychange', refresh)
setInterval(refresh, 60_000)
