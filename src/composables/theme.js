import { computed, ref, watch } from 'vue'
import { settings } from './settings.js'

// The colours are in assets/themes.css
export const THEMES = [
  { id: 'storybook', name: 'Storybook' },
  { id: 'heirloom', name: 'Heirloom' },
  { id: 'candlelight', name: 'Candlelight' },
  { id: 'burgundy', name: 'Burgundy' },
]

if (!THEMES.some(({ id }) => id === settings.theme)) settings.theme = THEMES[0].id

const darkDevice = window.matchMedia('(prefers-color-scheme: dark)')
const deviceIsDark = ref(darkDevice.matches)
darkDevice.addEventListener('change', () => { deviceIsDark.value = darkDevice.matches })

export const isDark = computed(() => (settings.mode === 'auto' ? deviceIsDark.value : settings.mode === 'dark'))

// The script in index.html sets the same two marks before the first paint
watch([() => settings.theme, isDark], () => {
  const page = document.documentElement
  page.dataset.theme = settings.theme
  page.dataset.mode = isDark.value ? 'dark' : 'light'

  // A phone colours the bar above the page like the header
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(page).getPropertyValue('--cover').trim()
}, { immediate: true, flush: 'sync' })
