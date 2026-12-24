<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { BookOpen, CalendarDays, Library } from 'lucide-vue-next'
import { nearestPlanDay, readingsOn } from '../data/reading-plan.js'
import { isWide } from '../composables/screen.js'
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
  // A wide screen shows the bookshelves on Today
  ...(isWide.value ? [] : [{ name: 'journey', label: 'Journey', to: '/journey', icon: Library }]),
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
  padding: 0 calc(var(--edge) - 18px) env(safe-area-inset-bottom);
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

/* In the header */
@media (min-width: 1000px) {
  .tabs {
    align-self: stretch;
    padding: 0;
    border: 0;
    background: none;
  }

  .tabs a {
    position: relative;
    flex: none;
    display: flex;
    gap: 8px;
    min-height: 0;
    padding: 0 18px;
    color: var(--cover-soft);
    font-size: 18px;
  }

  .tabs a:hover,
  .tabs a.current { color: white; }

  /* A ribbon marks the page you are on */
  .tabs a.current::before {
    content: '';
    position: absolute;
    top: 0;
    left: 21px;
    width: 14px;
    height: 17px;
    background: var(--gilt);
    clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%);
  }
}
</style>
