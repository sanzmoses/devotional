// Turns the numbers of the admin page into words and bars
import { addDays, dayDate, dayKey } from '../data/reading-plan.js'

const format = (date, options) => date.toLocaleString('en-US', options)
const shortDay = (date) => format(date, { month: 'short', day: 'numeric' })
const byDate = (one, other) => (one < other ? -1 : 1)

export const count = (number, noun, nouns = `${noun}s`) => `${number.toLocaleString('en-US')} ${number === 1 ? noun : nouns}`

export function duration(seconds) {
  if (seconds < 60) return `${seconds} sec`
  const minutes = Math.round(seconds / 60)
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

export const clock = (at) => format(new Date(at), { hour: 'numeric', minute: '2-digit' })

export function longDay(at) {
  const date = new Date(at)
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
  return format(date, { weekday: 'short', month: 'short', day: 'numeric', year })
}

export function ago(at) {
  const minutes = Math.floor((Date.now() - new Date(at)) / 60_000)
  if (minutes < 2) return 'Here now'
  if (minutes < 60) return `${minutes} min ago`
  const today = dayKey(new Date())
  const day = dayKey(new Date(at))
  if (day === today) return `Today, ${clock(at)}`
  return day === addDays(today, -1) ? `Yesterday, ${clock(at)}` : longDay(at)
}

// ---- Ranges ----

export const RANGES = [
  { id: 'today', name: 'Today', days: 1 },
  { id: 'week', name: '7 days', days: 7 },
  { id: 'month', name: '30 days', days: 30 },
  { id: 'all', name: 'All', days: null },
]

const firstDay = ({ days }) => addDays(dayKey(new Date()), 1 - days)

/** The moment a range starts, for the server */
export const rangeStart = (range) => (range.days ? dayDate(firstDay(range)).toISOString() : null)

// ---- Bars: { name, label, visits, more }. Only some bars have a label, so that they never touch. ----

export function barsByHour(hours) {
  return Array.from({ length: 24 }, (_, hour) => {
    const name = format(new Date(2027, 0, 1, hour), { hour: 'numeric' })
    return { name, label: hour % 6 ? '' : name, visits: hours[hour] ?? 0, more: '' }
  })
}

/** One bar for each day, or for each week or month when there are many days */
export function barsByDay(range, { since, days }) {
  const today = dayKey(new Date())
  const from = [range.days ? firstDay(range) : addDays(today, -6), ...(range.days || !since ? [] : [dayKey(new Date(since))])].sort(byDate)[0]
  const allDays = []
  for (let day = from; day <= today; day = addDays(day, 1)) allDays.push(day)

  const step = allDays.length <= 45 ? 'day' : allDays.length <= 200 ? 'week' : 'month'
  const start = {
    day: (day) => day,
    week: (day) => addDays(day, -dayDate(day).getDay()),
    month: (day) => `${day.slice(0, 7)}-01`,
  }[step]

  const bars = new Map(allDays.map((day) => [start(day), { visits: 0, seconds: 0, people: 0 }]))
  for (const { day, visits, seconds, people } of days) {
    const bar = bars.get(start(day))
    if (!bar) continue // the clock of that device is ahead
    bar.visits += visits
    bar.seconds += seconds
    bar.people += people
  }

  const every = Math.ceil(bars.size / 6)
  return {
    step,
    bars: [...bars].map(([key, { visits, seconds, people }], index) => {
      const date = dayDate(key)
      const isLabelled = bars.size <= 7 || (bars.size - 1 - index) % every === 0
      const label = step === 'month' ? format(date, { month: 'short' }) : bars.size <= 7 ? format(date, { weekday: 'short' }) : shortDay(date)
      const name = {
        day: format(date, { weekday: 'long', month: 'short', day: 'numeric' }),
        week: `Week of ${shortDay(date)}`,
        month: format(date, { month: 'long', year: 'numeric' }),
      }[step]
      // Somebody who comes on two days is one person, so people can't be added up
      const more = !visits ? '' : step === 'day' ? `${count(people, 'person', 'people')}, ${duration(seconds)}` : duration(seconds)
      return { name, label: isLabelled ? label : '', visits, more }
    }),
  }
}
