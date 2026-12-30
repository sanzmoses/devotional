import './composables/theme.js'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App).use(createPinia()).use(router)

// The layout depends on the page, so wait until it is known
router.isReady().then(() => app.mount('#app'))

// Visits while developing are not worth counting
if (import.meta.env.PROD) import('./composables/visits.js').then(({ recordVisits }) => recordVisits(router))
