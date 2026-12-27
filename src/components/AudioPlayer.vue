<script setup>
import { ref } from 'vue'
import { ChevronDown, Pause, Play } from 'lucide-vue-next'
import { VOICES } from '../data/voices.js'
import { settings } from '../composables/settings.js'
import { voice } from '../composables/voice.js'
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
      <!-- The real menu lies invisibly over the name, so a tap opens the phone's own picker -->
      <div class="voice">
        <span aria-hidden="true">Voice: <b>{{ voice.name }}</b></span>
        <ChevronDown :size="18" aria-hidden="true" />
        <select aria-label="Voice" :value="voice.id" @change="player.changeVoice($event.target.value)">
          <optgroup v-for="group in ['Women', 'Men']" :key="group" :label="group">
            <option v-for="{ id, name } in VOICES.filter((one) => one.group === group)" :key="id" :value="id">{{ name }}</option>
          </optgroup>
        </select>
      </div>
    </div>
    <p v-if="player.error" class="small" role="alert">{{ player.error }}</p>

    <div class="position">
      <span>{{ clock(dragged ?? player.position) }}</span>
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
      <span>{{ clock(player.length) }}</span>
    </div>

    <div class="controls">
      <button type="button" :aria-label="`Playback speed ${settings.playbackRate}`" @click="player.changeRate()">{{ settings.playbackRate }}×</button>
      <button type="button" aria-label="Back 15 seconds" @click="player.seek(player.position - 15)">−15</button>
      <button type="button" class="play" :aria-label="player.isPlaying ? 'Pause' : 'Play'" :aria-busy="player.isLoading" @click="player.toggle()">
        <i v-if="player.isLoading" class="spinner"></i>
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
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 30px;
  font-size: 16px;
}

.status a {
  flex: none;
  color: inherit;
  font-weight: 700;
  text-decoration: none;
}

.voice {
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
}

.voice span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.voice b { color: var(--action); }
.voice svg { flex: none; color: var(--action); }

.voice select {
  position: absolute;
  inset: -11px 0 -9px; /* 44px high, up to the edge of the player */
  width: 100%;
  opacity: 0;
  cursor: pointer;
}

[data-input='keyboard'] .voice:focus-within { outline: 3px solid var(--gold); outline-offset: 2px; }

.position {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  font-variant-numeric: tabular-nums lining-nums;
}

.position input {
  flex: 1;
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
  position: relative;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--action);
  color: var(--on-action);
}

/* Some voices need a few seconds to start */
.play .spinner {
  position: absolute;
  inset: -5px;
  width: auto;
  height: auto;
  color: var(--gold);
  animation: spin var(--turn, 0.9s) linear infinite, appear 0.2s 0.3s both;
}

@media (hover: hover) {
  .controls button:not(.play):hover { color: var(--action); }
  .voice:hover b { text-decoration: underline; }
}

/* One row across the window */
@media (min-width: 1000px) {
  .player {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 32px;
    min-height: var(--player);
  }

  .player > p { grid-column: 1 / -1; grid-row: 1; }
  .status { flex-direction: column; align-items: flex-start; gap: 0; }
  .status a { font: 700 20px/1.2 var(--serif); }
  .controls { gap: 8px; }
}
</style>
