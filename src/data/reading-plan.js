import plansConfig from './plans.json'
import { BIBLE_BOOKS, findBook } from './bible-books.js'

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WORDS_PER_MINUTE = 177 // measured speed of the recording we play

const plan = plansConfig.plans.find((p) => p.isDefault)
const monthFiles = import.meta.glob('./slow-bible-plan*/*.json', { eager: true, import: 'default' })

const twoDigits = (number) => String(number).padStart(2, '0')

// Days are identified by local calendar date, for example "2027-01-01"
export const dayKey = (date) => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`

export const dayDate = (key) => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const addDays = (key, count) => {
  const date = dayDate(key)
  date.setDate(date.getDate() + count)
  return dayKey(date)
}

const createReading = ({ book, verses }) => {
  const [chapter, range] = verses.split(':')
  const details = findBook(book)
  const name = book === 'Psalms' ? 'Psalm' : book // one chapter is "Psalm 24"

  return {
    ref: `${book} ${verses}`,
    label: `${name} ${verses.replace('-', '–')}`,
    chapterLabel: `${name} ${chapter}`,
    book,
    bookId: details.id,
    bookNumber: BIBLE_BOOKS.indexOf(details) + 1,
    testament: details.testament,
    chapter: Number(chapter),
    verses: range ? range.split('-').map(Number) : null,
    minutes: Math.max(1, Math.round(details.words[chapter - 1] / WORDS_PER_MINUTE)),
  }
}

// Map of day key to that day's readings, in date order. Every day starts with the Old Testament and ends with the New.
export const PLAN_DAYS = new Map()

for (const [year, directory] of Object.entries(plan.years)) {
  MONTH_NAMES.forEach((monthName, monthIndex) => {
    for (const { day, readings } of monthFiles[`./${directory}/${monthName}.json`].days) {
      const inBibleOrder = readings.map(createReading).sort((a, b) => a.bookNumber - b.bookNumber)
      PLAN_DAYS.set(`${year}-${twoDigits(monthIndex + 1)}-${twoDigits(day)}`, inBibleOrder)
    }
  })
}

const dayKeys = [...PLAN_DAYS.keys()]
export const FIRST_DAY = dayKeys[0]
export const LAST_DAY = dayKeys.at(-1)

export const isPlanDay = (key) => PLAN_DAYS.has(key)
export const readingsOn = (key) => PLAN_DAYS.get(key) ?? []
export const nearestPlanDay = (key) => (key < FIRST_DAY ? FIRST_DAY : key > LAST_DAY ? LAST_DAY : key)

// For each chapter: the readings that cover it, with the first day each one is assigned.
// A chapter is covered by one whole-chapter reading or by several verse ranges.
const chapterReadings = new Map()

for (const [day, readings] of PLAN_DAYS) {
  for (const reading of readings) {
    const key = `${reading.book} ${reading.chapter}`
    if (!chapterReadings.has(key)) chapterReadings.set(key, { whole: null, parts: new Map() })

    const chapter = chapterReadings.get(key)
    if (!reading.verses) chapter.whole ??= day
    else if (!chapter.parts.has(reading.ref)) chapter.parts.set(reading.ref, day)
  }
}

const chapterShare = (key, day) => {
  const { whole, parts } = chapterReadings.get(key)
  if (whole && whole <= day) return 1
  const partDays = [...parts.values()]
  return partDays.length ? partDays.filter((partDay) => partDay <= day).length / partDays.length : 0
}

/** How much of a testament the plan has covered from its first day up to and including this one */
export function testamentProgress(testament, day) {
  const books = BIBLE_BOOKS.filter((book) => book.testament === testament).map(({ name, words }) => {
    const shares = words.map((_, index) => chapterShare(`${name} ${index + 1}`, day))
    return {
      name,
      chapters: words.length,
      done: shares.filter((share) => share === 1).length,
      share: shares.reduce((sum, share) => sum + share, 0) / words.length,
    }
  })

  const chapters = books.reduce((sum, book) => sum + book.chapters, 0)
  const done = books.reduce((sum, book) => sum + book.done, 0)
  // Rounded, but never 100% before the last chapter
  const percent = done === chapters ? 100 : Math.min(99, Math.round((done / chapters) * 100))

  return { books, chapters, done, percent }
}

/** The day the plan completes the last chapter of a testament */
export function finishDay(testament) {
  return BIBLE_BOOKS.filter((book) => book.testament === testament)
    .flatMap(({ name, words }) => words.map((_, index) => {
      const { whole, parts } = chapterReadings.get(`${name} ${index + 1}`)
      const partsDone = [...parts.values()].sort().at(-1)
      return [whole, partsDone].filter(Boolean).sort()[0]
    }))
    .sort()
    .at(-1)
}
