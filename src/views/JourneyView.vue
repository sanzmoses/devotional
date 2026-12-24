<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import BookShelf from '../components/BookShelf.vue'
import CatchUp from '../components/CatchUp.vue'
import ReadTogether from '../components/ReadTogether.vue'
import { dayDate, finishDay } from '../data/reading-plan.js'
import { canShare } from '../services/sharing.js'
import { useProgressStore } from '../stores/progress.js'

const progress = useProgressStore()
const route = useRoute()

// Someone who opens an invitation link sees the form to join first, without the shelves above it
const isInvitation = computed(() => canShare && Boolean(route.query.join))

const format = (key) => dayDate(key).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
</script>

<template>
  <AppHeader>
    <template v-if="!isInvitation">
      <BookShelf testament="OT" :progress="progress.shelves.OT" />
      <BookShelf testament="NT" :progress="progress.shelves.NT" />
    </template>
  </AppHeader>
  <main class="page journey">
    <ReadTogether v-if="isInvitation" />
    <CatchUp />
    <ReadTogether v-if="canShare && !isInvitation" />
    <section class="box">
      <h2>Finish lines</h2>
      <p>The plan completes the Old Testament on {{ format(finishDay('OT')) }} and the New Testament on {{ format(finishDay('NT')) }}.</p>
    </section>
  </main>
</template>

<style scoped>
.journey { display: grid; gap: 16px; }
</style>
