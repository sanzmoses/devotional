<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Bookcase from '../components/Bookcase.vue'
import JourneyCards from '../components/JourneyCards.vue'
import { isWide } from '../composables/screen.js'

const route = useRoute()

// On a phone, the shelves would push the form of an invitation off the screen
const showShelves = computed(() => isWide.value || !route.query.join)
</script>

<template>
  <main class="split">
    <div v-if="showShelves" class="shelves"><Bookcase /></div>
    <div class="page"><JourneyCards /></div>
  </main>
</template>

<style scoped>
/* Overlaps the header by a pixel, so that no light line can show between them */
.shelves {
  margin-top: -1px;
  padding: 7px var(--edge) 18px;
  background: var(--cover);
}

@media (min-width: 1000px) {
  .shelves { order: 1; margin: 0; padding: 0; }
}
</style>
