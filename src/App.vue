<script setup>
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AudioPlayer from './components/AudioPlayer.vue'
import BottomTabs from './components/BottomTabs.vue'
import { usePlayerStore } from './stores/player.js'

const route = useRoute()
const player = usePlayerStore()

// The player shows while reading, and everywhere once the reader has started it
const showPlayer = computed(() => player.track && (route.name === 'read' || player.isPlaying || player.position > 0))
</script>

<template>
  <RouterView v-if="route.meta.fullPage" />
  <div v-else class="app">
    <div class="content"><RouterView /></div>
    <div class="dock">
      <AudioPlayer v-if="showPlayer" />
      <BottomTabs />
    </div>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  max-width: 600px;
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0 auto;
  background: var(--bg);
}

.content { flex: 1; }

.dock {
  position: sticky;
  bottom: 0;
  z-index: 1;
  background: var(--bg);
}
</style>
