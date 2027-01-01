<script setup>
import { nextTick, onUnmounted, ref } from 'vue'
import { browser, device } from '../composables/device.js'
import { askToEnter, lookAgain, sendCode, signIn, waitingNumber } from '../services/admin.js'
import { RefusedError } from '../services/supabase.js'
import { useProgressStore } from '../stores/progress.js'

defineProps({
  refusal: { type: String, default: '' }, // why this device is out again
})

const LOOK_EVERY = 4_000

const progress = useProgressStore()
const step = ref('ask') // ask, email, code
const email = ref('')
const code = ref('')
const codeInput = ref()
const isBusy = ref(false)
const problem = ref('')

async function run(action) {
  isBusy.value = true
  problem.value = ''
  try {
    await action()
  } catch (error) {
    problem.value =
      error instanceof RefusedError ? error.message
      : error.status === 429 ? 'Too many tries. Wait a minute, then try again.'
      : error.status >= 400 && error.status < 500 ? (step.value === 'code' ? 'That code is not right, or it is too old.' : 'That address does not work.')
      : 'Could not reach the server. Please try again.'
  } finally {
    isBusy.value = false
  }
}

const ask = () => run(() => askToEnter(progress.group?.name ?? ''))

const send = () => run(async () => {
  await sendCode(email.value.trim()).catch((error) => {
    if (error.status !== 422) throw error // no such account: the page does not tell
  })
  step.value = 'code'
  await nextTick()
  codeInput.value.focus()
})

const useCode = () => run(() => signIn(email.value.trim(), code.value.replace(/\D/g, '')))

function goTo(next) {
  step.value = next
  code.value = problem.value = ''
}

// While this device waits, it looks whether another one let it in. This page then makes way for the numbers.
const timer = setInterval(async () => {
  if (document.hidden || !waitingNumber.value) return
  await lookAgain().catch(() => {})
  if (!waitingNumber.value) problem.value = 'This device was not let in. You can ask again.'
}, LOOK_EVERY)
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <form v-if="step === 'ask'" class="box" @submit.prevent="ask">
    <h1>Admin</h1>
    <p v-if="refusal" role="alert">{{ refusal }}</p>
    <template v-if="waitingNumber">
      <p>Open this page on your other device, and let in this one:</p>
      <p class="number" role="status"><strong>{{ waitingNumber }}</strong>{{ device }}, {{ browser }}</p>
      <p class="soft small">This page then opens by itself.</p>
    </template>
    <template v-else>
      <p>See who visited and what they read. Only the admin’s devices can open this page.</p>
      <button type="submit" class="button button-main" :disabled="isBusy" :aria-busy="isBusy">
        <i v-if="isBusy" class="spinner"></i>Ask to open it here
      </button>
    </template>
    <button type="button" class="text-button" @click="goTo('email')">No other device at hand? Use email</button>
    <p v-if="problem" role="alert">{{ problem }}</p>
  </form>

  <form v-else class="box" @submit.prevent="step === 'email' ? send() : useCode()">
    <h1>Admin</h1>
    <label v-if="step === 'email'">Email<input v-model="email" type="email" required autocomplete="email"></label>
    <template v-else>
      <p>If {{ email }} is an admin’s address, an email with a code is on its way.</p>
      <label>Code<input ref="codeInput" v-model="code" type="text" required inputmode="numeric" pattern="\s*(\d\s*){6,10}" title="The numbers from the email" autocomplete="one-time-code"></label>
    </template>
    <button type="submit" class="button button-main" :disabled="isBusy" :aria-busy="isBusy">
      <i v-if="isBusy" class="spinner"></i>{{ step === 'email' ? 'Send me a code' : 'Open the page' }}
    </button>
    <button v-if="step === 'code'" type="button" class="text-button" @click="goTo('email')">Use another address, or get a new code</button>
    <button type="button" class="text-button" @click="goTo('ask')">Use my other device</button>
    <p v-if="problem" role="alert">{{ problem }}</p>
  </form>
</template>

<style scoped>
form { gap: 14px; max-width: 440px; margin: 0 auto; }

h1 { font-size: 30px; }

label { display: grid; gap: 4px; font-weight: 700; }

.number { display: flex; align-items: center; gap: 16px; }
.number strong { font-size: 52px; line-height: 1; }
</style>
