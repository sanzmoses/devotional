<template>
  <header class="header">
    <p class="title">Daily Devotional</p>
    <p class="subtitle">Reading the Bible with <strong>Kaye</strong></p>
    <slot />
  </header>
</template>

<style scoped>
.header {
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
</style>
