# devotional

Daily Devotional: a Bible reading plan for phones, with text, audio, ticks and a bookshelf that fills as you read. Built with Vue 3 and Vite.

## Reading plan

Each year has its own folder of month files in `src/data`, and `src/data/plans.json` says which folder belongs to which year. A new year needs a new folder and a line there.

Text and audio come from the [Free Use Bible API](https://bible.helloao.org), which needs no key.

## Shared progress

Ticks are saved on the phone. Readers who share a code also sync them through Supabase.

- `supabase/devotional_progress.sql` creates the tables and the three functions the app calls. It is safe to run again, for example in the Supabase SQL editor.
- `.env.production` holds the two public Supabase values. Vite builds them into the site, so the web host needs no env file and no PHP.
- Passwords go in `.env`, which git ignores. Never start a password's name with `VITE_`, because those values end up in the public site.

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
