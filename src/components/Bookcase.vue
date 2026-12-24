<script setup>
import { ref } from 'vue'
import { TESTAMENTS } from '../data/bible-books.js'
import { showBook } from '../composables/book-details.js'
import { shelves } from '../composables/shelves.js'

const bookcase = ref()
const reachable = ref('Genesis')

// The Tab key stops at one book, and the arrow keys move along the shelves
function moveFocus(event) {
  const spines = [...bookcase.value.querySelectorAll('.spine')]
  const current = spines.indexOf(event.target)
  const next = {
    ArrowLeft: current - 1,
    ArrowRight: current + 1,
    Home: 0,
    End: spines.length - 1,
  }[event.key]
  if (current < 0 || !spines[next]) return
  event.preventDefault()
  spines[next].focus()
}
</script>

<template>
  <div ref="bookcase" class="bookcase" @keydown="moveFocus">
    <section v-for="(progress, testament) in shelves" :key="testament" class="testament" :class="testament">
      <div class="heading">
        <h2>{{ TESTAMENTS[testament] }}</h2>
        <p>{{ progress.done }} of {{ progress.chapters }} chapters</p>
        <p class="percent">{{ progress.percent }}%</p>
      </div>

      <div class="shelf">
        <div v-for="book in progress.books" :key="book.name" class="slot">
          <button
            type="button"
            class="spine"
            :style="{ '--chapters': book.chapters }"
            :tabindex="book.name === reachable ? 0 : -1"
            :title="`${book.name}: ${book.done} of ${book.chapters} chapters`"
            :aria-label="`${book.name}, ${book.done} of ${book.chapters} chapters read`"
            aria-haspopup="dialog"
            @focus="reachable = book.name"
            @click="showBook(book.name)"
          >
            <span>{{ book.name }}</span>
            <!-- The gilt part repeats the name in dark, so it stays readable at any fill height -->
            <i :style="{ height: `${book.share * 100}%` }"><span>{{ book.name }}</span></i>
          </button>
        </div>
      </div>
    </section>
    <p class="hint">Choose a book to see who wrote it, when and why.</p>
  </div>
</template>

<style scoped>
.bookcase {
  --unit: 1px;
  color: var(--cover-soft);
}

.testament + .testament { margin-top: 22px; }

.heading {
  display: grid;
  grid-template: 'name percent' auto 'count percent' auto / 1fr auto;
  align-items: end;
  column-gap: 12px;
  margin-bottom: 14px;
}

.heading h2 { color: white; }

.percent {
  grid-area: percent;
  color: var(--gilt);
  font: 700 38px/1 var(--serif);
}

.shelf {
  display: grid;
  grid-template-columns: repeat(13, minmax(0, 1fr));
  row-gap: 12px;
}

.NT .shelf { grid-template-columns: repeat(14, minmax(0, 1fr)); }

.slot {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  border-bottom: 7px solid var(--board);
}

/* A taller book has more chapters. The New Testament has short books with long names, so it starts taller. */
.spine {
  --shortest: 96;
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: calc(100% - 2px);
  height: calc((var(--shortest) + var(--chapters) * 0.36) * var(--unit));
  overflow: hidden;
  border-radius: 3px 3px 0 0;
  background: var(--spine);
}

.NT .spine { --shortest: 110; }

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

.hint { margin-top: 18px; font-size: 15px; }

@media (hover: hover) {
  .spine { transition: transform 0.15s ease; }
  .spine:hover { transform: translateY(-5px); }
}

/*
 * Desktop: one bookcase as high as the window. 39 books make three shelves of 13 and
 * 27 books make three shelves of 9, so both sides share their boards and their spine width.
 */
@media (min-width: 1000px) {
  .bookcase {
    --unit: clamp(0.85px, min((100vh - 380px) / 404, 100vw / 1000), 1.7px);
    display: grid;
    grid-template-columns: 13fr 9fr;
    align-content: center;
    column-gap: clamp(28px, 3vw, 56px);
    max-width: 1340px;
    min-height: calc(100vh - var(--header) - var(--player));
    margin: 0 auto;
    padding: 28px clamp(28px, 3vw, 56px);
  }

  .testament + .testament { margin: 0; }
  .heading h2 { font-size: clamp(20px, 1.6vw, 30px); }
  .percent { font-size: clamp(32px, 3vw, 56px); }

  .shelf {
    grid-template-rows: calc(126 * var(--unit) + 8px) calc(162 * var(--unit) + 8px) calc(116 * var(--unit) + 8px);
    row-gap: 14px;
  }

  .NT .shelf { grid-template-columns: repeat(9, minmax(0, 1fr)); }
  .slot { border-bottom-width: 8px; }
  .spine, .NT .spine { --shortest: 108; }
  .spine span { font-size: clamp(12px, calc(13 * var(--unit)), 18px); }
  .hint { grid-column: 1 / -1; font-size: 16px; }
}

@media (prefers-reduced-motion: reduce) {
  .spine, .spine i { transition: none; }
}
</style>
