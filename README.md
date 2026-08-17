# DVD Library

An Android app (built with Expo/React Native) for tracking a personal physical DVD/Blu-ray
collection. Browse it like Netflix — posters, carousels, search, filters — add discs fast via
barcode scan or a TMDB title search, and keep everything stored locally on your phone with no
account required.

Primary use case: standing in a store, unsure if you already own a title — open the app,
search or scan, get an instant answer.

See [`docs/USER_STORIES.md`](docs/USER_STORIES.md) for the full feature vision,
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for how it's built, and
[`docs/DEVELOPMENT_PHASES.md`](docs/DEVELOPMENT_PHASES.md) for what's shipped so far vs. what's
still planned.

## Features

- Netflix-style dark-themed home screen (recently added, all movies, grouped by genre,
  wishlist) backed by a local SQLite database, with sortable browsing (title, date added,
  year, rating)
- Add a movie by searching [TMDB](https://www.themoviedb.org/) for real poster art, synopsis,
  cast, genre, and rating metadata, plus your own format/edition/condition/location notes
- Scan a disc's barcode to guess the title automatically and feed it straight into the same
  TMDB search/confirm flow, with a clean fallback to manual search when a barcode doesn't
  resolve, and duplicate-title detection on save either way
- Full movie detail view with edit/delete
- Search and multi-filter your library by title, actor, director, genre, and ownership
  (owned vs. wishlist)
- Mark titles as wishlist instead of owned, kept separate from your actual collection
- A library stats screen (totals, breakdown by format and genre)
- Export your library to a JSON file and re-import it (or move it to a new phone), with zero
  cloud dependency

Optional Google Drive sync is a deferred stretch goal — see the development phases doc for
the current status.

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS)
- An Android phone with the [Expo Go](https://expo.dev/go) app installed, or an Android
  emulator
- A free [TMDB](https://www.themoviedb.org/) account, for your own API key (see below)

## Getting a TMDB API key

Movie search/metadata is powered by [The Movie Database (TMDB)](https://www.themoviedb.org/),
which requires a free API key:

1. Create a free account at [themoviedb.org](https://www.themoviedb.org/signup).
2. Once logged in, go to **Settings → API** (or visit
   [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api) directly).
3. Click **Create** / **Request an API Key**, choose the **Developer** option, and fill in the
   short form (for personal/hobby use, application name and URL can just describe this
   project).
4. Once approved (usually instant), copy the **API Key (v3 auth)** value — not the "API Read
   Access Token".

## Installation

```bash
git clone <this-repo-url>
cd dvd-library
npm install
```

Copy the example env file and paste in your TMDB key:

```bash
cp .env.example .env
```

```
EXPO_PUBLIC_TMDB_API_KEY=your_tmdb_v3_api_key_here
```

Start the dev server:

```bash
npm start
```

Scan the QR code that appears with the Expo Go app on your Android phone (or press `a` to
launch an Android emulator). The app will load and live-reload as you edit files.

Barcode lookups use [UPCitemdb](https://www.upcitemdb.com/)'s free trial tier and need no
additional setup or API key.

## License

Licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE) — free to use, modify, and
share for personal/noncommercial purposes; commercial use is not permitted.
