<script setup>
import { computed, ref } from 'vue'
import { GROUPS, TESTAMENTS } from '../data/bible-books.js'
import { showBook } from '../composables/book-details.js'
import { isWide } from '../composables/screen.js'
import { shelves } from '../composables/shelves.js'

const bookcase = ref()
const reachable = ref('Genesis')

// 39 books make three shelves of 13. 27 books make two shelves on a phone, and three beside the others on a wide screen.
const columns = computed(() => ({ OT: 13, NT: isWide.value ? 9 : 14 }))

// Each shelf holds one or more groups of books
const testaments = computed(() => Object.entries(shelves.value).map(([id, progress]) => {
  const rows = []
  progress.books.forEach((book, index) => {
    if (index % columns.value[id] === 0) rows.push([])
    const row = rows.at(-1)
    if (row.at(-1)?.id === book.group) row.at(-1).books.push(book)
    else row.push({ id: book.group, books: [book] })
  })
  return { id, ...progress, rows }
}))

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
    <section v-for="testament in testaments" :key="testament.id" class="testament" :class="testament.id" :style="{ '--columns': columns[testament.id] }">
      <div class="heading">
        <h2>{{ TESTAMENTS[testament.id] }}</h2>
        <p>{{ testament.done }} of {{ testament.chapters }} chapters</p>
        <p class="percent">{{ testament.percent }}%</p>
      </div>

      <div v-for="(row, index) in testament.rows" :key="index" class="shelf">
        <div v-for="group in row" :key="group.id" :data-group="group.id" :style="{ '--books': group.books.length }" class="group">
          <div class="books">
            <button
              v-for="book in group.books"
              :key="book.name"
              type="button"
              class="spine"
              :style="{ '--chapters': book.chapters, '--share': book.share }"
              :tabindex="book.name === reachable ? 0 : -1"
              :title="`${book.name}, ${GROUPS[book.group]}: ${book.done} of ${book.chapters} chapters`"
              :aria-label="`${book.name}, ${GROUPS[book.group]}, ${book.done} of ${book.chapters} chapters read`"
              aria-haspopup="dialog"
              @focus="reachable = book.name"
              @click="showBook(book.name)"
            >
              <span>{{ book.name }}</span>
              <!-- The read part repeats the name in its own colour, so it stays readable at any fill height -->
              <i><span>{{ book.name }}</span></i>
            </button>
          </div>
          <!-- The shelf names the group. One or two books are too narrow for a name. -->
          <div class="board" aria-hidden="true">{{ group.books.length > 2 ? GROUPS[group.id] : '' }}</div>
        </div>
      </div>
    </section>
    <p class="hint">Choose a book to see who wrote it, when and why.</p>
  </div>
</template>

<style scoped>
.bookcase {
  --unit: 1px;
  --thickness: 19px; /* of a shelf */
  color: var(--cover-soft);
}

.testament + .testament { margin-top: 24px; }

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
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  align-items: end;
  background: linear-gradient(var(--board), var(--board)) bottom / 100% var(--thickness) no-repeat;
}

.shelf + .shelf { margin-top: 12px; }

.group { grid-column: span var(--books); }

.books {
  display: grid;
  grid-template-columns: repeat(var(--books), minmax(0, 1fr));
  align-items: end;
  justify-items: center;
}

/* The name of the group, like the label on the edge of a library shelf */
.board {
  height: var(--thickness);
  color: var(--cover-soft);
  font-size: 13px;
  font-weight: 700;
  line-height: var(--thickness);
  text-align: center;
  white-space: nowrap;
}

.group + .group .board { border-left: 2px solid var(--spine); }

/* A taller book has more chapters. The New Testament has short books with long names, so it starts taller. */
.spine {
  --shortest: 115;
  --band: 7px;
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: calc(100% - 2px);
  height: calc((var(--shortest) + var(--chapters) * 0.36) * var(--unit));
  overflow: hidden;
  border-radius: 3px 3px 0 0;
  background: var(--spine);
  font-size: 13px;
}

.NT .spine { --shortest: 129; }

/* The band shows the group, read or not */
.spine::after {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: var(--band);
  background: var(--group);
}

.spine i {
  position: absolute;
  inset: auto 0 0;
  height: calc((100% - var(--band) + 3px) * var(--share)); /* a finished book reaches below the band */
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: hidden;
  background: var(--read);
  transition: height 0.4s ease;
}

.spine span {
  flex: none;
  padding-top: 6px;
  color: var(--on-spine);
  font-style: normal;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.spine i span { color: var(--on-read); }

.hint { margin-top: 18px; font-size: 15px; }

@media (hover: hover) {
  .spine { transition: transform 0.15s ease; }
  .spine:hover { transform: translateY(-5px); }
}

/* Desktop: one bookcase as high as the window. Both sides share their boards and their spine width. */
@media (min-width: 1000px) {
  .bookcase {
    --unit: clamp(0.73px, min((100vh - 406px) / 464, 100vw / 1000), 1.7px);
    --thickness: 21px;
    display: grid;
    grid-template-columns: 13fr 9fr;
    align-content: center;
    column-gap: clamp(28px, 3vw, 56px);
    max-width: 1340px;
    min-height: calc(100vh - var(--header) - var(--player));
    margin: 0 auto;
    padding: 24px clamp(28px, 3vw, 56px);
  }

  .testament + .testament { margin: 0; }
  .heading h2 { font-size: clamp(20px, 1.6vw, 30px); }
  .percent { font-size: clamp(32px, 3vw, 56px); }

  /* As high as the tallest book on either side */
  .books { height: calc(146 * var(--unit)); }
  .shelf:nth-child(3) .books { height: calc(182 * var(--unit)); }
  .shelf:nth-child(4) .books { height: calc(136 * var(--unit)); }

  .spine, .NT .spine {
    --shortest: 128;
    --band: calc(7 * var(--unit));
    font-size: clamp(12px, calc(13 * var(--unit)), 18px);
  }

  .board { font-size: clamp(13px, 0.9vw, 15px); }
  .hint { grid-column: 1 / -1; font-size: 16px; }
}

@media (prefers-reduced-motion: reduce) {
  .spine, .spine i { transition: none; }
}
</style>
