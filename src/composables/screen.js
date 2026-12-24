import { ref } from 'vue'

// True when there is room for the desktop layout. The media queries in the styles use the same width.
const query = window.matchMedia('(min-width: 1000px)')

export const isWide = ref(query.matches)
query.addEventListener('change', () => { isWide.value = query.matches })
