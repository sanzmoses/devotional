<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { BookOpen, CalendarDays, Library } from 'lucide-vue-next'
import { nearestPlanDay, readingsOn } from '../data/reading-plan.js'
import { today } from '../composables/today.js'
import { usePlayerStore } from '../stores/player.js'
import { useProgressStore } from '../stores/progress.js'

const route = useRoute()
const player = usePlayerStore()
const progress = useProgressStore()

// "Read" opens what is playing, or else today's first unread chapter
const readLink = computed(() => {
  if (player.track) return `/read/${player.track.day}/${player.track.index}`
  const day = nearestPlanDay(today.value)
  const firstUnread = readingsOn(day).findIndex(({ ref }) => !progress.isRead(day, ref))
  return `/read/${day}/${Math.max(0, firstUnread)}`
})

const tabs = computed(() => [
  { name: 'today', label: 'Today', to: '/', icon: CalendarDays },
  { name: 'read', label: 'Read', to: readLink.value, icon: BookOpen },
  { name: 'journey', label: 'Journey', to: '/journey', icon: Library },
])
</script>

<template>
  <nav class="tabs" aria-label="Main">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.name"
      :to="tab.to"
      :class="{ current: route.name === tab.name }"
      :aria-current="route.name === tab.name ? 'page' : undefined"
    >
      <component :is="tab.icon" :size="23" :stroke-width="1.8" aria-hidden="true" />
      {{ tab.label }}
    </RouterLink>
  </nav>
</template>

<style scoped>
.tabs {
  display: flex;
  padding-bottom: env(safe-area-inset-bottom);
  border-top: 1px solid var(--line);
  background: var(--bg);
}

.tabs a {
  flex: 1;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 2px;
  min-height: 58px;
  color: var(--soft);
  font-size: 14px;
  line-height: 1.2;
  text-decoration: none;
}

.tabs a.current {
  color: var(--action);
  font-weight: 700;
}
</style>
