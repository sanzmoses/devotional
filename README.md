# devotional

Daily Devotional: a Bible reading plan with text, audio, notes on every book and a bookshelf that fills as the year goes on. Made for phones first, with its own layout from 1000 pixels wide. Built with Vue 3 and Vite.

## Reading plan

Each year has its own folder of month files in `src/data`, and `src/data/plans.json` says which folder belongs to which year. A new year needs a new folder and a line there.

Each day shows its readings in the order of the Bible, so the Old Testament comes first, whatever the order in the file.

The text comes from the [Free Use Bible API](https://bible.helloao.org), which needs no key.

The bookshelves follow the calendar, not the ticks. Every reading from the first day of the plan up to today counts as read (`src/composables/shelves.js`).

## Voices

`src/data/voices.js` lists the recordings a reader can choose from in the player. Three come from the same API. The others play from [OpenBible.com](https://openbible.com/audio/), the publisher's own site. The publisher has put its [files, audio included, in the public domain](https://berean.bible/terms.htm).

To add a voice, measure its words per minute too. The listening times in the app depend on it.

## Notes on the books

`src/data/book-notes.json` holds what the app tells about each of the 66 books: who wrote it, when, for whom, what was happening, some trivia and the references. The app loads the file when a reader opens the first book.

The notes are our own summaries of three sources:

- The introductions in the [ESV Global Study Bible](https://www.esv.org/resources/esv-global-study-bible/). They are under copyright, so the notes only cite and link them. Don't copy their text.
- Tyndale Open Study Notes and the Tyndale Open Bible Dictionary, both [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Adapted from Tyndale Open Study Notes. The original work by Tyndale House Publishers is available for free at http://www.tyndaleopenresources.com.

Because of that license, `book-notes.json` is also CC BY-SA 4.0. Keep the credit in the pop-up when you change the notes.

## Colours

`src/assets/themes.css` holds four themes, each with a light and a dark mode. Readers choose in the settings panel behind the gear, and the choice stays on their device. A new reader starts with Storybook, light or dark like the device.

To add a theme, copy the two blocks of another one in that file and add a line to `THEMES` in `src/composables/theme.js`.

Every group of books has its own colour, such as the law, the prophets and the gospels. `src/data/bible-books.js` says where each group starts, in the order of an English Bible.

## Loaders

Until the script has loaded, the page shows its own shape: the markup is in `index.html` and the styles are in `src/assets/loading.css`. The bookshelves there use the same measures as `Bookcase.vue`. When something moves on a page, move it there too, or the page jumps when it opens.

## Names and shared ticks

Ticks are saved in the browser. The app asks once for a name, and then also syncs them through Supabase. There are no accounts and no codes: whoever enters the same name on another device, and says "Yes, that's me", continues as that reader. A name is no secret, so nothing private belongs to it.

Two readers see each other's ticks when one sends the other a link ("Invite someone") and the other taps it.

- `supabase/devotional_progress.sql` creates the tables and the functions the app calls. It is safe to run again, for example in the Supabase SQL editor.
- `.env.production` holds the two public Supabase values. Vite builds them into the site, so the web host needs no env file and no PHP.
- Passwords go in `.env`, which git ignores. Never start a password's name with `VITE_`, because those values end up in the public site.

## Visits

The app counts its visits: what a reader opens, listens to and ticks, when and for how long, with the kind of device, its language, time zone, theme and voice, and the site they came from. It keeps no email, no IP address and no exact location. The name is the one the reader entered. Readers see this in the settings panel, and can switch it off there.

- `src/composables/visits.js` does the counting. Time stops when the app is out of sight, or after five minutes without a touch, but listening goes on. After half an hour away, a new visit starts. Without a connection, visits wait on the device. `npm run dev` counts nothing.
- `supabase/devotional_visits.sql` creates the tables and functions. Run it after `devotional_progress.sql`. Its first lines show how to add an admin, forget a reader or delete old visits.

An admin sees the visits at `/#/admin`. A name does not open that page, because anybody can enter any name. The database remembers the devices of the admin instead. A new device asks to open the page and shows a number, and a device that is already in lets it in with a tap. The first device, or one that is all alone, comes in with a code by email. The link in that email works only if the address of the site is in the list of redirect URLs in Supabase (Authentication, URL Configuration).

## Deploy

A push to `main` builds the site and uploads `dist` to Hostinger (`.github/workflows/deploy.yml`).

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```
