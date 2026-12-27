<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronLeft, ChevronRight, X } from 'lucide-vue-next'
import { BIBLE_BOOKS, TESTAMENTS, findBook } from '../data/bible-books.js'
import { loadBookNotes, openBook, showBook } from '../composables/book-details.js'
import { shelves } from '../composables/shelves.js'
import { hideDialog, showDialog } from '../composables/dialog.js'
import { esvUrl } from '../services/bible.js'
import SkeletonText from './SkeletonText.vue'

const route = useRoute()

const dialog = ref()
const text = ref()
const notes = ref(null) // of all books, by book code
const hasFailed = ref(false)

const book = computed(() => openBook.value && findBook(openBook.value))
const details = computed(() => notes.value?.[book.value.id])
const read = computed(() => shelves.value[book.value.testament].books.find(({ name }) => name === book.value.name))
const position = computed(() => BIBLE_BOOKS.indexOf(book.value))

async function load() {
  hasFailed.value = false
  try {
    notes.value = await loadBookNotes()
  } catch {
    hasFailed.value = true
  }
}

watch(openBook, async (name) => {
  if (!name) return hideDialog(dialog.value)
  if (!notes.value) load()
  await nextTick()
  showDialog(dialog.value)
  text.value.scrollTop = 0
})

const close = () => showBook(null)
// The phone's back button leaves the page. When the audio moves on to the next chapter, the notes stay open.
watch(() => route.name, close)
</script>

<template>
  <!-- Escape closes it too. A tap beside the pop-up lands on the dialog itself. -->
  <dialog ref="dialog" class="details" aria-labelledby="book-name" @close="close" @click.self="close">
    <template v-if="book">
      <header>
        <div>
          <p class="kind"><i :data-group="book.group"></i>{{ TESTAMENTS[book.testament] }}, {{ book.kind }}</p>
          <h2 id="book-name">{{ book.name }}</h2>
          <p>{{ read.done }} of {{ read.chapters }} {{ read.chapters === 1 ? 'chapter' : 'chapters' }} read</p>
        </div>
        <button type="button" class="icon-button" aria-label="Close" @click="close"><X :size="26" aria-hidden="true" /></button>
        <i class="gilt" :style="{ width: `${read.share * 100}%` }"></i>
      </header>

      <!-- Starts with the focus, so that the arrow keys scroll it -->
      <div ref="text" class="text" tabindex="0" autofocus>
        <template v-if="details">
          <dl>
            <div>
              <dt>Written by</dt>
              <dd><b>{{ details.writer }}</b> {{ details.writerNote }}</dd>
            </div>
            <div>
              <dt>When</dt>
              <dd><b>{{ details.date }}</b> {{ details.dateNote }}</dd>
            </div>
            <div>
              <dt>For whom</dt>
              <dd><b>{{ details.audience }}</b></dd>
            </div>
          </dl>

          <h3>What was happening</h3>
          <p>{{ details.context }}</p>

          <h3>Did you know?</h3>
          <ul class="trivia">
            <li v-for="fact in details.trivia" :key="fact">{{ fact }}</li>
          </ul>

          <h3>References</h3>
          <ul class="references">
            <li>
              <template v-for="(verse, index) in details.verses" :key="verse">{{ index ? ', ' : '' }}<a :href="esvUrl(verse)" target="_blank" rel="noopener">{{ verse.replace('-', '–') }}</a></template>
            </li>
            <li><a :href="details.esv.url" target="_blank" rel="noopener">{{ details.esv.title }}</a>, ESV Global Study Bible</li>
            <li>
              Adapted from <a href="https://tyndaleopenresources.com" target="_blank" rel="noopener">Tyndale Open Study Notes</a> and the Tyndale Open Bible Dictionary,
              free from Tyndale House Publishers (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>)
            </li>
          </ul>
        </template>

        <div v-else-if="hasFailed" class="box" role="alert">
          <p>The notes could not load. Check your connection.</p>
          <button type="button" class="button" @click="load">Try again</button>
        </div>
        <!-- The questions are known, only the answers are on their way -->
        <template v-else>
          <p class="unseen" role="status">Loading the notes on {{ book.name }}</p>
          <dl>
            <div v-for="question in ['Written by', 'When', 'For whom']" :key="question">
              <dt>{{ question }}</dt>
              <dd><SkeletonText :paragraphs="[question === 'For whom' ? 1 : 3]" /></dd>
            </div>
          </dl>
          <h3>What was happening</h3>
          <SkeletonText :paragraphs="[6]" />
          <h3>Did you know?</h3>
          <SkeletonText :paragraphs="[2, 3]" />
        </template>
      </div>

      <nav aria-label="Other books">
        <button v-if="position > 0" type="button" @click="showBook(BIBLE_BOOKS[position - 1].name)">
          <ChevronLeft :size="20" aria-hidden="true" />{{ BIBLE_BOOKS[position - 1].name }}
        </button>
        <button v-if="position < BIBLE_BOOKS.length - 1" type="button" class="next" @click="showBook(BIBLE_BOOKS[position + 1].name)">
          {{ BIBLE_BOOKS[position + 1].name }}<ChevronRight :size="20" aria-hidden="true" />
        </button>
      </nav>
    </template>
  </dialog>
</template>

<style scoped>
.details {
  position: fixed;
  inset: 0;
  z-index: 3;
  width: 100%;
  max-width: 640px;
  max-height: 88vh;
  max-height: 88dvh;
  margin: auto auto -1px; /* ends below the screen, so that no line of the page can show there */
  padding: 0;
  border: 0;
  border-radius: 18px 18px 0 0;
  background: linear-gradient(var(--cover) 50%, var(--bg) 0); /* no light edge around the dark header */
  color: var(--ink);
}

.details:not([open]) { display: none; }

.details[open] {
  display: flex;
  flex-direction: column;
  animation: rise 0.22s ease-out;
}

.details::backdrop { background: rgb(0 0 0 / 0.6); }

@keyframes rise {
  from { opacity: 0; transform: translateY(28px); }
}

header {
  position: relative;
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 12px 20px 22px;
  background: var(--cover);
  color: var(--cover-soft);
}

header h2 { margin: 2px 0 4px; color: white; font-size: 34px; }

.kind { display: flex; align-items: center; gap: 8px; line-height: 1.25; }

.kind i {
  flex: none;
  width: 14px;
  height: 14px;
  border-radius: 3px;
  background: var(--group);
}

/* How much of the book is read */
.gilt {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 5px;
  background: var(--gilt);
}

.text {
  flex: 1;
  padding: 18px 22px 22px;
  background: var(--bg);
  overflow-y: auto;
  overscroll-behavior: contain;
  outline-offset: -3px;
}

dl { margin: 0; }

dl > div {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
}

dt { color: var(--soft); }
dd { margin: 0; }
dd b { display: block; }

h3 { margin: 22px 0 6px; font: 700 21px/1.2 var(--serif); }

ul { margin: 0; padding: 0 0 0 20px; }
li + li { margin-top: 8px; }
.trivia li::marker { color: var(--gold); }
.references { color: var(--soft); font-size: 15px; }

nav {
  flex: none;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 12px calc(4px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--line);
}

nav button {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 48px;
  padding: 0 8px;
  color: var(--action);
  font-weight: 700;
}

nav .next { margin-left: auto; }

@media (min-width: 700px) {
  .details {
    max-height: min(84vh, 820px);
    margin: auto;
    border-radius: 18px;
  }
}

@media (hover: hover) {
  header .icon-button:not(:disabled):hover { background: var(--spine); }
  nav button:hover { text-decoration: underline; }
}

@media (prefers-reduced-motion: reduce) {
  .details[open] { animation: none; }
}
</style>
