<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { readingsOn } from '../data/reading-plan.js'
import { settings } from '../composables/settings.js'
import { today } from '../composables/today.js'
import { useProgressStore } from '../stores/progress.js'
import { RefusedError } from '../services/sharing.js'

const progress = useProgressStore()
const route = useRoute()

const name = ref('')
const code = ref('')
const isJoining = ref(false)
const isBusy = ref(false)
const problem = ref('')
const copied = ref(false)

// An invitation link fills in the code
watch(() => route.query.join, (invitedCode) => {
  if (!invitedCode) return
  code.value = invitedCode
  isJoining.value = true
}, { immediate: true })

const todayCount = computed(() => readingsOn(today.value).length)
const isInvitedElsewhere = computed(() => route.query.join && route.query.join !== progress.group?.code)
const shownCode = computed(() => progress.group?.code.match(/.{4}/g).join('-'))
const joinLink = computed(() => `${location.origin}${location.pathname}#/journey?join=${progress.group?.code}`)

async function submit() {
  isBusy.value = true
  problem.value = ''
  try {
    if (isJoining.value) await progress.join(code.value, name.value.trim())
    else await progress.start(name.value.trim())
  } catch (error) {
    problem.value = error instanceof RefusedError ? error.message : 'Could not reach the server. Please try again.'
  } finally {
    isBusy.value = false
  }
}

async function invite() {
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Daily Devotional', text: 'Read the Bible with me', url: joinLink.value })
    } else {
      await navigator.clipboard.writeText(joinLink.value)
      copied.value = true
      setTimeout(() => { copied.value = false }, 2500)
    }
  } catch (error) {
    if (error.name !== 'AbortError') problem.value = `Send this link: ${joinLink.value}`
  }
}

function leave() {
  if (window.confirm('Stop sharing on this device? Your ticks stay here.')) progress.leave()
}
</script>

<template>
  <section class="box">
    <template v-if="progress.group">
      <h2>Reading together</h2>
      <p v-if="isInvitedElsewhere">This invitation is for another group. To join it, stop sharing on this device first.</p>
      <ul>
        <li v-for="member in progress.members" :key="member.id">
          <b>{{ member.name }}</b><span v-if="todayCount">{{ member.readToday }} of {{ todayCount }} today</span>
        </li>
        <li v-if="progress.isMeeting" class="skeleton">
          <span class="unseen" role="status">Loading the others in the group</span><i class="bone"></i><i class="bone"></i>
        </li>
      </ul>
      <p>Code <strong class="code">{{ shownCode }}</strong></p>
      <p class="soft small">Anyone with this code can join, so share it only with people you read with. On your other phone or computer, join with the same name to see your own ticks there.</p>
      <button type="button" class="button button-main" @click="invite">{{ copied ? 'Link copied' : 'Invite someone' }}</button>
      <button type="button" class="text-button" @click="leave">Stop sharing on this device</button>
      <p v-if="progress.syncMessage" class="small" role="status">{{ progress.syncMessage }}</p>
    </template>

    <form v-else @submit.prevent="submit">
      <h2>Read together</h2>
      <p>See each other's ticks. No account needed.</p>
      <p v-if="settings.countVisits" class="soft small">The owner of this app then sees your name with your visits. You can switch that off in the settings.</p>
      <label>Your name<input v-model="name" type="text" required maxlength="30" pattern=".*\S.*" autocomplete="given-name"></label>
      <label v-if="isJoining">Code<input v-model="code" type="text" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
      <button type="submit" class="button button-main" :disabled="isBusy" :aria-busy="isBusy">
        <i v-if="isBusy" class="spinner"></i>{{ isBusy ? (isJoining ? 'Joining' : 'Starting') : isJoining ? 'Join' : 'Start sharing' }}
      </button>
      <button type="button" class="text-button" @click="isJoining = !isJoining; problem = ''">{{ isJoining ? 'Start a new group instead' : 'I have a code' }}</button>
    </form>
    <p v-if="problem" class="problem" role="alert">{{ problem }}</p>
  </section>
</template>

<style scoped>
form { display: grid; gap: 12px; }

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

ul { margin: 0; padding: 0; list-style: none; }

li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid var(--line);
}

li b { overflow-wrap: anywhere; }
li span { flex: none; font-size: 15px; }

li.skeleton { --shine: var(--tint); }
li .bone { width: 84px; height: 14px; margin: 6px 0; }

.code { font-size: 20px; letter-spacing: 0.04em; white-space: nowrap; }

.problem { overflow-wrap: anywhere; }
</style>
