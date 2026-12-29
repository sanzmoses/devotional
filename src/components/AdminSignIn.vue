<script setup>
import { nextTick, ref } from 'vue'
import { sendCode, signIn } from '../services/admin.js'

defineProps({
  refusal: { type: String, default: '' }, // why the last account could not come in
})

const email = ref('')
const code = ref('')
const codeInput = ref()
const isSent = ref(false)
const isBusy = ref(false)
const problem = ref('')

async function submit() {
  isBusy.value = true
  problem.value = ''
  try {
    if (isSent.value) {
      await signIn(email.value.trim(), code.value.replace(/\D/g, ''))
      return
    }
    try {
      await sendCode(email.value.trim())
    } catch (error) {
      if (error.status !== 422) throw error // no such account: the page does not tell
    }
    isSent.value = true
    await nextTick()
    codeInput.value.focus()
  } catch (error) {
    problem.value =
      error.status === 429 ? 'Too many tries. Wait a minute, then try again.'
      : error.status >= 400 && error.status < 500 ? (isSent.value ? 'That code is not right, or it is too old.' : 'That address does not work.')
      : 'Could not reach the server. Please try again.'
  } finally {
    isBusy.value = false
  }
}

function startAgain() {
  isSent.value = false
  code.value = problem.value = ''
}
</script>

<template>
  <form class="box" @submit.prevent="submit">
    <h1>Admin</h1>
    <p v-if="refusal" role="alert">{{ refusal }}</p>
    <template v-if="!isSent">
      <p>See who visited and what they read. A code comes by email.</p>
      <label>Email<input v-model="email" type="email" required autocomplete="email"></label>
    </template>
    <template v-else>
      <p>If {{ email }} is an admin's address, an email with a code is on its way.</p>
      <label>Code<input ref="codeInput" v-model="code" type="text" required inputmode="numeric" pattern="\s*(\d\s*){6,10}" title="The numbers from the email" autocomplete="one-time-code"></label>
    </template>
    <button type="submit" class="button button-main" :disabled="isBusy" :aria-busy="isBusy">
      <i v-if="isBusy" class="spinner"></i>{{ isSent ? 'Sign in' : 'Send me a code' }}
    </button>
    <button v-if="isSent" type="button" class="text-button" @click="startAgain">Use another address, or get a new code</button>
    <p v-if="problem" role="alert">{{ problem }}</p>
  </form>
</template>

<style scoped>
form { gap: 14px; max-width: 440px; margin: 0 auto; }

h1 { font-size: 30px; }

label { display: grid; gap: 4px; font-weight: 700; }

input {
  width: 100%;
  min-height: 48px;
  padding: 0 12px;
  border: 1.5px solid var(--soft);
  border-radius: 10px;
  background: var(--bg);
  font-size: 18px;
  font-weight: 400;
}
</style>
