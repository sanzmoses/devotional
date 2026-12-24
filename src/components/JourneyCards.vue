<script setup>
import ReadTogether from './ReadTogether.vue'
import { dayDate, finishDay } from '../data/reading-plan.js'
import { canShare } from '../services/sharing.js'

const format = (key) => dayDate(key).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
</script>

<template>
  <div class="cards">
    <ReadTogether v-if="canShare" />
    <section class="box">
      <h2>Finish lines</h2>
      <p>The bookshelves follow the calendar, so they fill up day by day, even without ticks.</p>
      <p>The plan completes the Old Testament on {{ format(finishDay('OT')) }} and the New Testament on {{ format(finishDay('NT')) }}.</p>
    </section>
  </div>
</template>

<style scoped>
.cards { display: grid; gap: 16px; }
</style>
