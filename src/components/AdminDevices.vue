<script setup>
import { ago, longDay } from '../composables/visit-stats.js'
import { isThisDevice } from '../services/admin.js'

defineProps({
  devices: { type: Array, required: true },
  isAsking: { type: Boolean, default: false }, // or they can open the page already
})
defineEmits(['decide'])

const title = ({ device, browser }) => `${device}, ${browser}`
</script>

<template>
  <section class="box" :role="isAsking ? 'status' : null">
    <h2>{{ isAsking ? 'Let this device in?' : 'Devices that open this page' }}</h2>
    <p v-if="isAsking">Only if it is yours, and shows the same number.</p>
    <ul>
      <li v-for="row in devices" :key="row.id">
        <strong v-if="isAsking" class="number">{{ row.number }}</strong>
        <span class="what">
          <b>{{ title(row) }}</b>
          <span class="soft small">{{ isAsking ? `${row.name || 'No name'}, asked ${ago(row.asked_at) === 'Here now' ? 'just now' : ago(row.asked_at)}` : isThisDevice(row.id) ? 'This device' : `Since ${longDay(row.allowed_at)}` }}</span>
        </span>
        <span class="actions">
          <button v-if="isAsking" type="button" class="button button-main" @click="$emit('decide', row, true)">Let in</button>
          <button v-if="isAsking || !isThisDevice(row.id)" type="button" class="text-button" @click="$emit('decide', row, false)">{{ isAsking ? 'No' : 'Remove' }}</button>
        </span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
ul { margin: 0; padding: 0; list-style: none; }

li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  min-height: 60px;
  padding: 6px 0;
}

li + li { border-top: 1px solid var(--line); }

.number { font-size: 34px; line-height: 1; }
.what { flex: 1 1 150px; display: grid; line-height: 1.3; }
.actions { display: flex; align-items: center; gap: 16px; }
.actions .button { width: auto; min-height: 46px; padding: 4px 18px; }
.actions .text-button { min-width: 44px; padding: 0 4px; }
</style>
