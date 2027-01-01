<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { hideDialog, showDialog } from '../composables/dialog.js'
import { isNaming } from '../composables/naming.js'
import { settings } from '../composables/settings.js'
import { RefusedError } from '../services/sharing.js'
import { useProgressStore } from '../stores/progress.js'

const progress = useProgressStore()
const route = useRoute()

const dialog = ref()
const input = ref()
const name = ref('')
const knownName = ref('') // somebody already reads with this name
const isSomebodyElse = ref(false)
const isBusy = ref(false)
const problem = ref('')

const invitation = computed(() => route.query.join)

// The app asks once. An invitation asks again, because it needs a name.
const askNewReader = () => {
  if (!progress.group && (invitation.value || (!settings.hasAskedName && route.name !== 'admin'))) isNaming.value = true
}
onMounted(askNewReader)
watch(invitation, askNewReader)

watch(isNaming, async (isOpen) => {
  if (!isOpen) return hideDialog(dialog.value)
  name.value = knownName.value = problem.value = ''
  isSomebodyElse.value = false
  await nextTick()
  showDialog(dialog.value)
}, { flush: 'post' })

function close() {
  settings.hasAskedName = true
  isNaming.value = false
}

async function enter(isMe) {
  isBusy.value = true
  problem.value = ''
  try {
    const { taken, name: known } = await progress.enter(name.value, { isMe, code: invitation.value })
    if (taken) knownName.value = known
    else close()
  } catch (error) {
    problem.value = error instanceof RefusedError ? error.message : 'Could not reach the server. Please try again.'
  } finally {
    isBusy.value = false
  }
}

async function useAnotherName() {
  knownName.value = problem.value = ''
  isSomebodyElse.value = true
  await nextTick()
  input.value.focus()
}
</script>

<template>
  <dialog ref="dialog" class="name" aria-labelledby="name-title" @close="close" @click.self="close">
    <form v-if="isNaming" @submit.prevent="enter(Boolean(knownName))">
      <template v-if="knownName">
        <h2 id="name-title">Is that you, {{ knownName }}?</h2>
        <p>Somebody already reads here with this name. If it is you, your ticks come to this device too.</p>
        <button type="submit" class="button button-main" :disabled="isBusy" :aria-busy="isBusy">
          <i v-if="isBusy" class="spinner"></i>Yes, that’s me
        </button>
        <button type="button" class="button" :disabled="isBusy" @click="useAnotherName">No, I’m somebody else</button>
      </template>

      <template v-else>
        <h2 id="name-title">{{ invitation ? 'You are invited to read together' : 'What is your name?' }}</h2>
        <p v-if="isSomebodyElse">Add something to your name, such as the first letter of your last name.</p>
        <p v-else-if="invitation">Enter your name, and you see each other’s ticks.</p>
        <p v-else>Enter the same name on your other phone or computer, and your ticks are there too.</p>
        <input ref="input" v-model="name" type="text" required maxlength="30" pattern=".*\S.*" aria-label="Your name" autocomplete="given-name" autofocus>
        <button type="submit" class="button button-main" :disabled="isBusy" :aria-busy="isBusy">
          <i v-if="isBusy" class="spinner"></i>Continue
        </button>
        <button type="button" class="text-button" @click="close">Not now</button>
        <p v-if="settings.countVisits" class="soft small">The owner of this app sees your name with what you read here. You can switch that off in the settings.</p>
      </template>
      <p v-if="problem" role="alert">{{ problem }}</p>
    </form>
  </dialog>
</template>

<style scoped>
/* Near the top, so that the keyboard of a phone does not cover it */
.name {
  --top: max(16px, 9vh);
  position: fixed;
  inset: 0;
  z-index: 4;
  width: calc(100% - 32px);
  max-width: 420px;
  max-height: calc(100% - var(--top) - 16px);
  margin: var(--top) auto auto;
  padding: 24px 22px 20px;
  border: 0;
  border-radius: 18px;
  background: var(--bg);
  color: var(--ink);
  overflow-y: auto;
}

.name:not([open]) { display: none; }
.name[open] { animation: rise 0.22s ease-out; }
.name::backdrop { background: rgb(0 0 0 / 0.6); }

@keyframes rise {
  from { opacity: 0; transform: translateY(28px); }
}

form { display: grid; gap: 14px; }

h2 { font-size: 28px; overflow-wrap: anywhere; }

@media (min-width: 1000px) {
  .name { --top: 20vh; padding: 30px 30px 24px; }
}

@media (prefers-reduced-motion: reduce) {
  .name[open] { animation: none; }
}
</style>
