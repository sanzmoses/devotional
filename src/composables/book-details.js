import { ref } from 'vue'
import notesUrl from '../data/book-notes.json?url'

// Name of the book whose details are open, or null
export const openBook = ref(null)
export const showBook = (name) => { openBook.value = name }

let request

/** Background notes on all 66 books, fetched the first time a reader opens one */
export function loadBookNotes() {
  request ??= fetch(notesUrl).then((response) => {
    if (!response.ok) throw new Error(`Book notes request failed: ${response.status}`)
    return response.json()
  })
  request.catch(() => { request = null }) // so that "Try again" can work
  return request
}
