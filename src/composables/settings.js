import { reactive, watch } from 'vue'

const STORAGE_KEY = 'devotional-settings'

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {}
  } catch {
    return {}
  }
}

// Choices that stay on this device. A mode is light, dark or auto; auto follows the device.
export const settings = reactive({ theme: 'storybook', mode: 'auto', textSize: 20, playbackRate: 1, voice: null, countVisits: true, hasAskedName: false, ...load() })

watch(settings, () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Private browsing can refuse storage; the choice then lasts until the app closes
  }
})
