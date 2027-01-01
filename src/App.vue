<script setup>
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import AudioPlayer from './components/AudioPlayer.vue'
import BookDetails from './components/BookDetails.vue'
import MainNav from './components/MainNav.vue'
import NameDialog from './components/NameDialog.vue'
import { isWide } from './composables/screen.js'
import { canShare } from './services/sharing.js'
import { usePlayerStore } from './stores/player.js'

const route = useRoute()
const player = usePlayerStore()

// The player shows while reading, and everywhere once the reader has started it
const showPlayer = computed(() => player.track && (route.name === 'read' || player.hasPlayed))

// Safari marks the focus after a tap too. In app.css, only readers who use the keyboard see the mark.
const noteInput = ({ type }) => {
  document.documentElement.dataset.input = type === 'keydown' ? 'keyboard' : 'pointer'
}
window.addEventListener('pointerdown', noteInput, true)
window.addEventListener('keydown', noteInput, true)
</script>

<template>
  <RouterView v-if="route.meta.fullPage" />
  <div v-else class="app">
    <!-- On a phone, the chapter starts at the top of the screen -->
    <AppHeader v-if="isWide || route.name !== 'read'" />
    <div class="content"><RouterView /></div>
    <div class="dock">
      <AudioPlayer v-if="showPlayer" />
      <MainNav v-if="!isWide" />
    </div>
    <BookDetails />
    <NameDialog v-if="canShare" />
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.content { flex: 1; }

.dock {
  position: sticky;
  bottom: 0;
  z-index: 1;
  background: var(--bg);
  box-shadow: 0 1px var(--bg); /* while scrolling, part of a pixel can stay open at the edge of the window */
}

@media (min-width: 1000px) {
  .content { display: grid; }
}
</style>
