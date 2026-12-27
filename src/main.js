import './composables/theme.js'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App).use(createPinia()).use(router)

// The layout depends on the page, so wait until it is known
router.isReady().then(() => app.mount('#app'))
