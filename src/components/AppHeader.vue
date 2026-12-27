<script setup>
import { isWide } from '../composables/screen.js'
import MainNav from './MainNav.vue'
import SettingsPanel from './SettingsPanel.vue'
</script>

<template>
  <header class="header">
    <div class="name">
      <p class="title">Daily Devotional</p>
      <p class="subtitle">Reading the Bible with <strong>Kaye</strong></p>
    </div>
    <MainNav v-if="isWide" class="nav" />
    <SettingsPanel />
  </header>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: calc(16px + env(safe-area-inset-top)) var(--edge) 16px;
  background: var(--cover);
  color: var(--cover-soft);
}

.title {
  color: white;
  font: 700 26px/1.1 var(--serif);
}

.subtitle { font-size: 16px; }
.subtitle strong { color: white; }

@media (min-width: 1000px) {
  .header {
    position: sticky;
    top: 0;
    z-index: 2;
    height: var(--header);
    padding-block: 0;
    box-shadow: 0 -1px var(--cover); /* the same as under the player, see App.vue */
  }

  .name { display: flex; align-items: center; gap: 16px; }
  .subtitle { padding-top: 5px; font-size: 17px; }
  .nav { margin-left: auto; }
}
</style>
