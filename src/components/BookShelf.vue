<script setup>
import { TESTAMENTS } from '../data/bible-books.js'

const props = defineProps({
  testament: { type: String, required: true }, // OT or NT
  progress: { type: Object, required: true }, // from testamentProgress()
})

// The New Testament has short books with long names, so its spines start taller
const baseHeight = props.testament === 'OT' ? 96 : 110
const spineHeight = ({ chapters }) => `${baseHeight + chapters * 0.36}px`
</script>

<template>
  <section class="testament">
    <div class="heading">
      <div>
        <h2>{{ TESTAMENTS[testament] }}</h2>
        <p>{{ progress.done }} of {{ progress.chapters }} chapters</p>
      </div>
      <p class="percent">{{ progress.percent }}%</p>
    </div>

    <div
      class="shelf"
      :class="testament"
      role="img"
      :aria-label="`${TESTAMENTS[testament]} bookshelf, ${progress.done} of ${progress.chapters} chapters read`"
    >
      <div v-for="book in progress.books" :key="book.name" class="slot">
        <div
          class="spine"
          :style="{ height: spineHeight(book) }"
          :title="`${book.name}: ${book.done} of ${book.chapters} chapters`"
        >
          <span>{{ book.name }}</span>
          <!-- The gilt part repeats the name in dark, so it stays readable at any fill height -->
          <i :style="{ height: `${book.share * 100}%` }"><span>{{ book.name }}</span></i>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.testament { margin-top: 22px; }

.heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.heading h2 { color: white; }

.percent {
  color: var(--gilt);
  font: 700 38px/1 var(--serif);
}

.shelf {
  display: grid;
  grid-template-columns: repeat(13, minmax(0, 1fr));
  row-gap: 12px;
}

.shelf.NT { grid-template-columns: repeat(14, minmax(0, 1fr)); }

.slot {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  border-bottom: 7px solid var(--board);
}

.spine {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: calc(100% - 2px);
  overflow: hidden;
  border-radius: 3px 3px 0 0;
  background: var(--spine);
}

.spine i {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: hidden;
  background: var(--gilt);
  transition: height 0.4s ease;
}

.spine span {
  flex: none;
  padding-top: 6px;
  color: white;
  font-size: 13px;
  font-style: normal;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.spine i span { color: #33101b; }

@media (prefers-reduced-motion: reduce) {
  .spine i { transition: none; }
}
</style>
