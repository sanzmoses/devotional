<script setup>
import { ref } from 'vue'
import { Pause, Play } from 'lucide-vue-next'
import { settings } from '../composables/settings.js'
import { usePlayerStore } from '../stores/player.js'

const player = usePlayerStore()
const dragged = ref(null) // seconds under the thumb while the reader drags

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

const drop = (event) => {
  player.seek(Number(event.target.value))
  dragged.value = null
}
</script>

<template>
  <section class="player" aria-label="Audio">
    <div class="status">
      <RouterLink :to="`/read/${player.track.day}/${player.track.index}`">{{ player.reading.chapterLabel }}</RouterLink>
      <span>{{ clock(dragged ?? player.position) }} / {{ clock(player.length) }}</span>
    </div>
    <p v-if="player.error" class="small" role="alert">{{ player.error }}</p>

    <input
      type="range"
      min="0"
      :max="Math.floor(player.length)"
      :value="Math.floor(dragged ?? player.position)"
      aria-label="Position in chapter"
      :aria-valuetext="clock(dragged ?? player.position)"
      @input="dragged = Number($event.target.value)"
      @change="drop"
    >

    <div class="controls">
      <button type="button" :aria-label="`Playback speed ${settings.playbackRate}`" @click="player.changeRate()">{{ settings.playbackRate }}×</button>
      <button type="button" aria-label="Back 15 seconds" @click="player.seek(player.position - 15)">−15</button>
      <button type="button" class="play" :aria-label="player.isPlaying ? 'Pause' : 'Play'" @click="player.toggle()">
        <component :is="player.isPlaying ? Pause : Play" :size="26" fill="currentColor" :stroke-width="1" aria-hidden="true" />
      </button>
      <button type="button" aria-label="Forward 15 seconds" @click="player.seek(player.position + 15)">+15</button>
      <button type="button" aria-label="Next reading" @click="player.next()">Next</button>
    </div>
  </section>
</template>

<style scoped>
.player {
  padding: 8px var(--edge);
  border-top: 1px solid var(--line);
  background: var(--tint);
}

.status {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 15px;
  font-variant-numeric: tabular-nums lining-nums;
}

.status a {
  color: inherit;
  font-weight: 700;
  text-decoration: none;
}

input {
  display: block;
  width: 100%;
  height: 28px;
  margin: 0;
  accent-color: var(--action);
  cursor: pointer;
}

.controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.controls button {
  min-width: 52px;
  height: 48px;
  font-weight: 700;
}

.controls .play {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--action);
  color: var(--on-action);
}

@media (hover: hover) {
  .controls button:not(.play):hover { color: var(--action); }
}

/* One row across the window */
@media (min-width: 1000px) {
  .player {
    display: grid;
    grid-template-columns: 190px minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 32px;
    min-height: var(--player);
  }

  .player > p { grid-column: 1 / -1; grid-row: 1; }
  .status { flex-direction: column; gap: 0; font-size: 16px; }
  .status a { font: 700 20px/1.2 var(--serif); }
  .controls { gap: 8px; }
}
</style>
