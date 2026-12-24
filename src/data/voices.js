// Recordings of the whole Berean Standard Bible. The publisher has put them in the public domain: https://berean.bible/terms.htm
// The app starts with the first voice. The speeds are measured, and give the listening times in the app.
// The addresses are made here, because phones only allow play() directly after a tap, with no time to look them up.

const digits = (number, length) => String(number).padStart(length, '0')

// Three voices come from the Free Use Bible API, like the text
const fromApi = (name) => ({ bookId, chapter }) =>
  `https://audio.bible.helloao.org/api/BSB/${bookId}/${chapter}/audio/${name}.mp3`

// The publisher has more of them, in files such as BSB_11_1Ki_016_A.mp3
const fromPublisher = (folder, ending) => ({ bookId, bookNumber, chapter }) => {
  const book = bookId === 'TIT' ? 'Tts' : bookId.replace(/([A-Z])([A-Z]+)/, (_, first, rest) => first + rest.toLowerCase())
  return `https://openbible.com/audio/${folder}/BSB_${digits(bookNumber, 2)}_${book}_${digits(chapter, 3)}_${ending}.mp3`
}

export const VOICES = [
  { id: 'souer', name: 'Bob Souer', group: 'Men', wordsPerMinute: 177, url: fromApi('souer') },
  { id: 'hays', name: 'Barry Hays', group: 'Men', wordsPerMinute: 142, url: fromApi('hays') },
  { id: 'david', name: 'David', group: 'Men', wordsPerMinute: 154, url: fromApi('david') },
  { id: 'surrey', name: 'Frederick Surrey', group: 'Men', wordsPerMinute: 167, url: fromPublisher('bsb_frederick_surrey', 'FS') },
  { id: 'gilbert', name: 'Jordan Scott Gilbert', group: 'Men', wordsPerMinute: 169, url: fromPublisher('gilbert', 'G') },
  { id: 'arabella', name: 'Arabella', group: 'Women', wordsPerMinute: 158, url: fromPublisher('arabella', 'A') },
  { id: 'sophia', name: 'Sophia', group: 'Women', wordsPerMinute: 152, url: fromPublisher('sophia', 'S') },
]
