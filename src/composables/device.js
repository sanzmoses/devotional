// A few words about the device, such as "iPhone" and "Safari". Browsers pretend to be each other, so the order matters.
const agent = navigator.userAgent
const first = (names) => names.find(([, pattern]) => pattern.test(agent))?.[0]

// An iPad says it is a Mac, but no Mac has a touch screen
const isTablet = /Macintosh/.test(agent) && navigator.maxTouchPoints > 1

export const device = isTablet ? 'iPad' : first([
  ['iPhone', /iPhone|iPod/],
  ['iPad', /iPad/],
  ['Android phone', /Android.*Mobile/],
  ['Android tablet', /Android/],
  ['Windows computer', /Windows/],
  ['Mac', /Macintosh/],
  ['Chromebook', /CrOS/],
  ['Linux computer', /Linux/],
]) ?? 'Other device'

export const browser = first([
  ['Facebook app', /FBAN|FBAV|Messenger/],
  ['Instagram app', /Instagram/],
  ['Samsung Internet', /SamsungBrowser/],
  ['Edge', /Edg/],
  ['Opera', /OPR\/|OPT\//],
  ['Firefox', /Firefox|FxiOS/],
  ['Chrome', /Chrome|CriOS/],
  ['Safari', /Safari/],
]) ?? 'Other browser'
