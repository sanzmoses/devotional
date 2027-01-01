<script setup>
import { nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Check, MonitorSmartphone, Moon, Settings, Sun, X } from 'lucide-vue-next'
import { GROUPS } from '../data/bible-books.js'
import { hideDialog, showDialog } from '../composables/dialog.js'
import { THEMES, isDark } from '../composables/theme.js'
import { isNaming } from '../composables/naming.js'
import { settings } from '../composables/settings.js'
import { isAllowed } from '../services/admin.js'
import { hasServer } from '../services/supabase.js'
import { useProgressStore } from '../stores/progress.js'

const MODES = [
  { id: 'light', name: 'Light', icon: Sun },
  { id: 'dark', name: 'Dark', icon: Moon },
  { id: 'auto', name: 'Auto', icon: MonitorSmartphone },
]

const route = useRoute()
const progress = useProgressStore()
const panel = ref()
const isClosing = ref(false)
const problem = ref('')

// The panel slides out before it closes
async function close() {
  if (isClosing.value || !panel.value?.hasAttribute('open')) return
  isClosing.value = true
  await nextTick()
  await Promise.allSettled((panel.value?.getAnimations?.() ?? []).map((animation) => animation.finished))
  isClosing.value = false
  if (panel.value) hideDialog(panel.value)
}

async function enterName() {
  await close()
  isNaming.value = true
}

async function useAnotherName() {
  if (!window.confirm(`Use another name on this device? The ticks of ${progress.group.name} come back with that name.`)) return
  problem.value = ''
  if (await progress.forgetName()) enterName()
  else problem.value = 'Your last ticks could not be sent yet. Check your connection, then try again.'
}

// The phone's back button leaves the page
watch(() => route.name, close)
</script>

<template>
  <button type="button" class="icon-button gear" aria-label="Settings" aria-haspopup="dialog" @click="showDialog(panel)">
    <Settings :size="25" :stroke-width="1.8" aria-hidden="true" />
  </button>

  <!-- A choice shows at once, and the panel stays open, so the reader can compare. A tap beside it lands on the dialog itself. -->
  <dialog ref="panel" class="settings" :class="{ closing: isClosing }" aria-labelledby="settings-title" @cancel.prevent="close" @click.self="close">
    <div class="sheet">
      <header>
        <h2 id="settings-title">Settings</h2>
        <button type="button" class="icon-button" aria-label="Close" @click="close"><X :size="26" aria-hidden="true" /></button>
      </header>

      <div class="choices">
        <fieldset>
          <legend>Theme</legend>
          <div class="themes">
            <label v-for="theme in THEMES" :key="theme.id">
              <input v-model="settings.theme" type="radio" name="theme" :value="theme.id">
              <span class="picture" aria-hidden="true">
                <span class="shelf" :data-theme="theme.id">
                  <span class="books"><i v-for="(name, group) in GROUPS" :key="group" :data-group="group"></i></span>
                </span>
              </span>
              <span class="name">{{ theme.name }}</span>
              <Check class="check" :size="14" :stroke-width="3.5" aria-hidden="true" />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Light or dark</legend>
          <div class="modes">
            <label v-for="mode in MODES" :key="mode.id">
              <input v-model="settings.mode" type="radio" name="mode" :value="mode.id">
              <span><component :is="mode.icon" :size="18" aria-hidden="true" />{{ mode.name }}</span>
            </label>
          </div>
          <p v-if="settings.mode === 'auto'" class="note">Follows this device, which is {{ isDark ? 'dark' : 'light' }} now.</p>
        </fieldset>

        <fieldset v-if="hasServer">
          <legend>Your name</legend>
          <template v-if="progress.group">
            <p class="who">{{ progress.group.name }}</p>
            <button type="button" class="text-button" @click="useAnotherName">Use another name</button>
            <p v-if="problem" role="alert">{{ problem }}</p>
          </template>
          <button v-else type="button" class="button" @click="enterName">Enter your name</button>
        </fieldset>

        <fieldset v-if="hasServer">
          <legend>Visits</legend>
          <label class="switch">
            Count my visits
            <input v-model="settings.countVisits" type="checkbox" role="switch" aria-describedby="visits-note"><i></i>
          </label>
          <p id="visits-note" class="note">The owner of this app sees your name, what is opened here, when and for how long, and the kind of device and its time zone.</p>
          <RouterLink v-if="isAllowed" to="/admin" class="button">See who visited</RouterLink>
        </fieldset>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.gear { margin-right: -9px; } /* the gear itself ends at the edge of the page */

.settings {
  position: fixed;
  inset: 0 0 0 auto;
  z-index: 3;
  width: min(340px, 86vw);
  max-width: none;
  height: 100%;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: var(--bg);
  color: var(--ink);
  box-shadow: 0 0 40px rgb(0 0 0 / 0.4);
}

.settings:not([open]) { display: none; }
.settings[open] { animation: slide-in 0.26s cubic-bezier(0.2, 0.8, 0.2, 1); }
.settings.closing { animation: slide-out 0.18s ease-in forwards; }

/* Light enough to see the page change behind it */
.settings::backdrop { background: rgb(0 0 0 / 0.3); animation: fade 0.26s; }
.settings.closing::backdrop { opacity: 0; transition: opacity 0.18s; }

@keyframes slide-in { from { transform: translateX(100%); } }
@keyframes slide-out { to { transform: translateX(100%); } }
@keyframes fade { from { opacity: 0; } }

.sheet { display: flex; flex-direction: column; height: 100%; }

header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(12px + env(safe-area-inset-top)) 9px 12px 20px;
  background: var(--cover);
  color: white;
}

.choices {
  flex: 1;
  display: grid;
  align-content: start;
  gap: 28px;
  padding: 22px 20px calc(24px + env(safe-area-inset-bottom));
  overflow-y: auto;
  overscroll-behavior: contain;
}

fieldset { margin: 0; padding: 0; border: 0; }

legend { margin-bottom: 10px; padding: 0; font: 700 20px/1.2 var(--serif); }

label { position: relative; cursor: pointer; }

/* The real choice lies invisibly over its picture, so the arrow keys work */
label input {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.themes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 14px; }
.themes label { display: grid; gap: 7px; font-size: 16px; line-height: 1.2; text-align: center; }

.picture { display: block; border-radius: 12px; }

.shelf {
  display: block;
  padding: 14px 14px 12px;
  border-radius: 12px;
  background: var(--cover);
  box-shadow: 0 0 0 1px var(--spine);
}

.books {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 54px;
  border-bottom: 5px solid var(--board);
}

.books i { flex: 1; height: 88%; border-radius: 2px 2px 0 0; background: var(--read); }
.books i:nth-child(2) { height: 100%; }
.books i:nth-child(4) { height: 78%; }
.books i:nth-child(5) { height: 94%; }
.books i:nth-child(n + 6) { height: 84%; background: linear-gradient(var(--group) 24%, var(--spine) 0); }

.themes input:checked ~ .picture { box-shadow: 0 0 0 2px var(--bg), 0 0 0 5px var(--action); }
.themes input:checked ~ .name { font-weight: 700; }

.check {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 24px;
  height: 24px;
  padding: 5px;
  border-radius: 50%;
  background: var(--action);
  color: var(--on-action);
  opacity: 0;
}

.themes input:checked ~ .check { opacity: 1; }

.modes {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 3px;
  padding: 3px;
  border-radius: 12px;
  background: var(--tint);
}

.modes span {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  border-radius: 9px;
  font-size: 16px;
}

.modes input:checked + span { background: var(--action); color: var(--on-action); font-weight: 700; }

.switch { display: flex; align-items: center; justify-content: space-between; min-height: 44px; }

.switch i {
  width: 52px;
  height: 32px;
  padding: 4px;
  border-radius: 16px;
  background: var(--soft);
  transition: background 0.15s;
}

.switch i::before {
  content: '';
  display: block;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--bg);
  transition: transform 0.15s;
}

.switch input:checked + i { background: var(--action); }
.switch input:checked + i::before { transform: translateX(20px); }

.choices .button { margin-top: 14px; }
legend + .button { margin-top: 0; }
.who { font-size: 19px; overflow-wrap: anywhere; }

.note { margin-top: 10px; color: var(--soft); font-size: 15px; line-height: 1.35; }

[data-input='keyboard'] input:focus-visible ~ .picture { outline: 3px solid var(--gold); outline-offset: 7px; }
[data-input='keyboard'] input:focus-visible + span { outline: 3px solid var(--gold); outline-offset: 1px; }

@media (hover: hover) {
  header .icon-button:not(:disabled):hover { background: var(--spine); }
  .themes label:hover .name { text-decoration: underline; }
}

@media (prefers-reduced-motion: reduce) {
  .settings[open], .settings.closing, .settings::backdrop { animation: none; }
  .switch i, .switch i::before { transition: none; }
}
</style>
