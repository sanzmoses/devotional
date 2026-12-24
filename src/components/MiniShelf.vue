<script setup>
import { TESTAMENTS } from '../data/bible-books.js'

defineProps({
  shelves: { type: Object, required: true }, // { OT, NT } from testamentProgress()
})
</script>

<template>
  <RouterLink
    to="/journey"
    class="mini-shelf"
    :aria-label="`Old Testament ${shelves.OT.percent} percent, New Testament ${shelves.NT.percent} percent. Open Journey`"
  >
    <span v-for="(progress, testament) in shelves" :key="testament" class="testament" :style="{ flex: progress.books.length }">
      <span>{{ TESTAMENTS[testament] }}</span>
      <strong>{{ progress.percent }}%</strong>
      <span class="spines">
        <i
          v-for="book in progress.books"
          :key="book.name"
          :style="{ height: `${54 + book.chapters * 0.31}%`, '--read': `${book.share * 100}%` }"
        ></i>
      </span>
    </span>
  </RouterLink>
</template>

<style scoped>
.mini-shelf {
  display: flex;
  gap: 14px;
  padding: 12px 14px 14px;
  border-radius: 14px;
  background: var(--cover);
  color: white;
  text-decoration: none;
}

.testament {
  display: grid;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.25;
}

.testament strong {
  color: var(--gilt);
  font: 700 26px/1.1 var(--serif);
}

.spines {
  display: flex;
  align-items: flex-end;
  gap: 1.5px;
  height: 44px;
  margin-top: 6px;
  border-bottom: 4px solid var(--board);
}

.spines i {
  flex: 1;
  border-radius: 1px 1px 0 0;
  background: linear-gradient(var(--gilt), var(--gilt)) bottom / 100% var(--read) no-repeat #8a3350;
}
</style>
