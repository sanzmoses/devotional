<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { readingsOn } from '../data/reading-plan.js'
import { isNaming } from '../composables/naming.js'
import { today } from '../composables/today.js'
import { useProgressStore } from '../stores/progress.js'
import { RefusedError } from '../services/sharing.js'

const progress = useProgressStore()
const route = useRoute()
const router = useRouter()

const isBusy = ref(false)
const problem = ref('')
const copied = ref(false)

const todayCount = computed(() => readingsOn(today.value).length)
const others = computed(() => progress.members.slice(1).map(({ name }) => name))
const isInvited = computed(() => route.query.join && route.query.join !== progress.group?.code)
const link = computed(() => `${location.origin}${location.pathname}#/journey?join=${progress.group?.code}`)

async function invite() {
  problem.value = ''
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Daily Devotional', text: 'Read the Bible with me', url: link.value })
    } else {
      await navigator.clipboard.writeText(link.value)
      copied.value = true
      setTimeout(() => { copied.value = false }, 2500)
    }
  } catch (error) {
    if (error.name !== 'AbortError') problem.value = `Send this link: ${link.value}`
  }
}

async function run(action) {
  isBusy.value = true
  problem.value = ''
  try {
    await action()
  } catch (error) {
    problem.value = error instanceof RefusedError ? error.message : 'Could not reach the server. Please try again.'
  } finally {
    isBusy.value = false
  }
}

const accept = () => run(() => progress.enter(progress.group.name, { isMe: true, code: route.query.join }))
function stop() {
  if (window.confirm(`Stop reading together with ${others.value.join(' and ')}? You keep your name and your ticks.`)) run(async () => {
    await progress.readAlone()
    router.replace({ query: {} }) // the invitation of that group
  })
}
</script>

<template>
  <section class="box">
    <template v-if="!progress.group">
      <h2>Read together</h2>
      <p>Enter your name, and then see each other’s ticks.</p>
      <button type="button" class="button button-main" @click="isNaming = true">Enter your name</button>
    </template>

    <template v-else-if="isInvited">
      <h2>You are invited to read together</h2>
      <p>You then see each other’s ticks.<template v-if="others.length"> You stop reading with {{ others.join(' and ') }}.</template></p>
      <button type="button" class="button button-main" :disabled="isBusy" :aria-busy="isBusy" @click="accept">
        <i v-if="isBusy" class="spinner"></i>Read together
      </button>
      <RouterLink :to="{ query: {} }" replace class="text-button">Not now</RouterLink>
    </template>

    <template v-else>
      <h2>{{ others.length ? 'Reading together' : 'Read together' }}</h2>
      <ul>
        <li v-for="member in progress.members" :key="member.id">
          <b>{{ member.name }}</b><span v-if="todayCount">{{ member.readToday }} of {{ todayCount }} today</span>
        </li>
        <li v-if="progress.isMeeting" class="skeleton">
          <span class="unseen" role="status">Loading the others in the group</span><i class="bone"></i><i class="bone"></i>
        </li>
      </ul>
      <p class="soft small">Send a link to somebody you read with. They tap it, and you see each other’s ticks. Anyone with the link can join.</p>
      <button type="button" class="button button-main" @click="invite">{{ copied ? 'Link copied' : 'Invite someone' }}</button>
      <button v-if="others.length" type="button" class="text-button" :disabled="isBusy" @click="stop">Stop reading together</button>
      <p v-if="progress.syncMessage" class="small" role="status">{{ progress.syncMessage }}</p>
    </template>
    <p v-if="problem" class="problem" role="alert">{{ problem }}</p>
  </section>
</template>

<style scoped>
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

a.text-button { display: grid; place-items: center; }

.problem { overflow-wrap: anywhere; }
</style>
