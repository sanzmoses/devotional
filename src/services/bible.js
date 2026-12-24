// Bible text and audio from the Free Use Bible API (https://bible.helloao.org). No key needed.
const TEXT_URL = 'https://bible.helloao.org/api/BSB'
const AUDIO_URL = 'https://audio.bible.helloao.org/api/BSB'

export const TRANSLATION_NAME = 'Berean Standard Bible'

// Built without asking the API first, because phones only allow play() directly after a tap
export const audioUrl = ({ bookId, chapter }) => `${AUDIO_URL}/${bookId}/${chapter}/audio/souer.mp3`

/** Address of a passage such as "Acts 5:12-23" in the English Standard Version */
export const esvUrl = (passage) =>
  `https://www.biblegateway.com/passage/?search=${encodeURIComponent(passage)}&version=ESV`

const TIMEOUT = 20_000
const chapters = new Map()

/** Load a chapter once and keep it while the app is open */
export function loadChapter({ bookId, chapter }) {
  const url = `${TEXT_URL}/${bookId}/${chapter}.json`

  if (!chapters.has(url)) {
    // iOS 15 has no AbortSignal.timeout; there the browser's own limit applies
    const request = fetch(url, { signal: AbortSignal.timeout?.(TIMEOUT) }).then((response) => {
      if (!response.ok) throw new Error(`Chapter request failed: ${response.status}`)
      return response.json()
    })
    request.catch(() => chapters.delete(url)) // so that "Try again" can work
    chapters.set(url, request)
  }

  return chapters.get(url).then((data) => data.chapter.content)
}

const startsAttached = /^[,.;:!?)\]’”—]/
const endsAttached = /[(\[‘“—]$/
const endsLine = /[,.;:!?)\]’”—]$/

const joinText = (before, after) =>
  !before || startsAttached.test(after) || endsAttached.test(before) ? before + after : `${before} ${after}`

/**
 * Turn API content into headings and paragraphs for one reading.
 * A paragraph has lines (poetry has many, prose one); a line has runs, each with an optional verse number.
 */
export function formatPassage(content, verses) {
  const [from, to] = verses ?? [1, Infinity]
  const blocks = []
  let headings = []
  let paragraph = null
  let line = null

  const newLine = (indent, isTitle = false) => {
    if (!paragraph) {
      paragraph = { type: 'paragraph', lines: [] }
      blocks.push(paragraph)
    }
    line = { indent, isTitle, runs: [] }
    paragraph.lines.push(line)
  }
  const endParagraph = () => {
    paragraph = null
    line = null
  }

  for (const item of content) {
    if (item.type === 'heading' || item.type === 'hebrew_subtitle') {
      endParagraph()
      headings.push({ type: 'heading', text: item.content.join(' ') })
    } else if (item.type === 'line_break') {
      endParagraph()
    } else if (item.type === 'verse' && (item.number < from || item.number > to)) {
      endParagraph()
      headings = []
    } else if (item.type === 'verse') {
      blocks.push(...headings)
      headings = []

      let number = item.number
      let afterNote = false

      for (const part of item.content) {
        if (part.noteId !== undefined) {
          afterNote = true
          continue
        }
        if (part.heading) {
          endParagraph()
          blocks.push({ type: 'heading', text: part.heading })
          continue
        }
        if (part.lineBreak) {
          if (part.paragraph) endParagraph()
          else line = null
          continue
        }

        const text = part.text ?? part
        const indent = part.poem ?? 0
        const lastRun = line?.runs.at(-1)
        // A footnote can split one line of poetry into two parts
        const sameLine = line && !line.isTitle && line.indent === indent
          && (!indent || (afterNote && (!endsLine.test(lastRun?.text ?? '') || startsAttached.test(text))))

        if (part.descriptive) newLine(0, true)
        else if (!sameLine) newLine(indent)

        const isNewVerse = number !== null && !part.descriptive
        const run = line.runs.at(-1)
        if (run && !isNewVerse) run.text = joinText(run.text, text)
        else line.runs.push({ number: isNewVerse ? number : null, text })

        if (isNewVerse) number = null
        afterNote = false
      }
    }
  }

  return blocks
}
