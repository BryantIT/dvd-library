# DVD Library App — Architecture

Companion to [USER_STORIES.md](./USER_STORIES.md). Stack chosen around JavaScript/React
familiarity so most of this should feel like web dev with different native APIs underneath.

## 1. Stack Choice: React Native + Expo

**Recommendation: React Native with the Expo framework, TypeScript.**

Why this over native Kotlin/Java:
- It's React — components, hooks, props/state, npm packages all carry over directly.
- Expo wraps the native APIs you need (camera/barcode scanning, filesystem, sharing, secure
  storage, OAuth) as JS-callable modules, so you avoid writing any Kotlin/Java yourself.
- Expo's dev client gives you live reload on a real Android phone during development — same
  loop as a web dev server.
- Still produces a real installable `.apk`/`.aab` via EAS Build (Expo's cloud build service, or
  local Gradle build if you want zero cloud dependency).

TypeScript is recommended, not required — it's the same JS you know with optional type
annotations, and it pays off fast once you have a `Movie` shape referenced in 15 files.

| Concern | Choice | Why |
|---|---|---|
| App framework | **React Native (Expo, managed workflow)** | JS/React skills transfer directly |
| Language | **TypeScript** | Autocomplete + catches shape mismatches from API responses |
| Navigation | **React Navigation** (native-stack + bottom-tabs) | De facto standard, config-based like Next.js routing |
| Lists/carousels | **Shopify FlashList** | Drop-in `FlatList` replacement, handles large scrollable rows at 60fps |
| Local database | **expo-sqlite** + **Drizzle ORM** | Real SQL for filtering/joins (actor/director queries); Drizzle gives typed queries like Prisma but works with SQLite on-device |
| Server-state/caching | **TanStack Query (React Query)** | Caches TMDB API responses, handles loading/error states, dedupes requests — same library you'd use on a web app |
| Local app state | **Zustand** | Minimal, no boilerplate — simpler than Redux, familiar if you've used any hook-based store |
| Camera/barcode scan | **expo-camera** (built-in barcode scanning) | No native code; returns scanned value in a JS callback |
| Image caching | **expo-image** | Disk-caches poster art automatically |
| File export/import | **expo-file-system** + **expo-sharing** | Write/read a JSON file, hand it to Android's share sheet |
| Cloud sync | **expo-auth-session** (Google OAuth) + **Google Drive REST API** via `fetch` | No SDK lock-in — plain REST calls you already know how to make |
| Testing | **Jest** + **React Native Testing Library** | Same testing patterns as web React |
| Build/dev | **Expo CLI + EAS Build** | `expo start` for dev loop; EAS produces the installable app |

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         UI Layer                             │
│   Screens (Home, Search, Detail, Scan, AddManual, Settings)  │
│   React Navigation for routing between them                  │
└───────────────┬───────────────────────────┬──────────────────┘
                │                           │
        ┌───────▼────────┐         ┌────────▼─────────┐
        │  Zustand stores │         │ React Query hooks │
        │ (UI/local state)│         │ (remote API calls)│
        └───────┬────────┘         └────────┬─────────┘
                │                           │
        ┌───────▼───────────────────────────▼─────────┐
        │              Service Layer                   │
        │  MovieMetadataService (TMDB client)           │
        │  BarcodeLookupService (UPC → product lookup)  │
        │  LibraryRepository (SQLite CRUD via Drizzle)  │
        │  ExportImportService (JSON file in/out)       │
        │  CloudSyncService (Google Drive REST)         │
        └───────┬───────────────────────┬───────────────┘
                │                       │
        ┌───────▼────────┐     ┌────────▼─────────┐
        │  SQLite (device) │     │ External APIs     │
        │  source of truth │     │ TMDB, UPC lookup,  │
        │                  │     │ Google Drive       │
        └──────────────────┘     └───────────────────┘
```

Core principle: **SQLite is the source of truth.** External APIs are only ever used to *populate*
a local record at add-time (or re-fetch on demand); the app never requires network access to
browse/search/filter the collection (satisfies US-5.1/US-5.2/US-7.2).

---

## 3. Data Model (SQLite via Drizzle)

```ts
// db/schema.ts
import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const movies = sqliteTable('movies', {
  id: text('id').primaryKey(),          // uuid, generated on add
  title: text('title').notNull(),
  year: integer('year'),
  overview: text('overview'),
  posterUrl: text('poster_url'),        // cached local file path after download
  runtimeMinutes: integer('runtime_minutes'),
  format: text('format'),               // 'DVD' | 'Blu-ray' | '4K' | 'Other'
  edition: text('edition'),             // e.g. "Director's Cut"
  condition: text('condition'),         // user note
  location: text('location'),           // shelf/box note
  barcode: text('barcode'),             // UPC scanned, nullable
  tmdbId: integer('tmdb_id'),           // link back to source API record
  isWishlist: integer('is_wishlist', { mode: 'boolean' }).default(false),
  dateAdded: integer('date_added', { mode: 'timestamp' }).notNull(),
});

export const people = sqliteTable('people', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  role: text('role'),                   // 'actor' | 'director'
});

export const movieCredits = sqliteTable('movie_credits', {
  movieId: text('movie_id').notNull(),
  personId: text('person_id').notNull(),
  role: text('role'),                   // 'actor' | 'director'
  character: text('character'),         // nullable, actors only
});

export const genres = sqliteTable('genres', {
  id: integer('id').primaryKey(),       // TMDB genre id, reused as-is
  name: text('name').notNull(),
});

export const movieGenres = sqliteTable('movie_genres', {
  movieId: text('movie_id').notNull(),
  genreId: integer('genre_id').notNull(),
});
```

Normalizing people/genres into their own tables (rather than JSON blobs on `movies`) is what
makes **US-2.2 filter by actor/director/genre** a real indexed SQL query instead of a full-table
scan-and-parse.

---

## 4. Key Flows

### 4.1 Barcode scan → add (US-3.1–3.3)

```
[Scan screen: expo-camera onBarcodeScanned]
        │  raw UPC string
        ▼
[BarcodeLookupService.lookup(upc)]
   → calls a UPC database (e.g. UPCitemdb free tier)
   → returns a product title/brand guess, NOT rich movie metadata
        │  title guess (or "not found" → US-3.2 fallback to manual)
        ▼
[MovieMetadataService.search(title)]
   → calls TMDB /search/movie
   → returns candidate matches (poster, year, overview)
        │  user confirms correct match in a review sheet
        ▼
[MovieMetadataService.getDetails(tmdbId)]
   → fetch full credits (cast/director) + genres
        │
        ▼
[LibraryRepository.insert(movie, credits, genres)]
   → writes to SQLite; downloads poster via expo-image, caches locally
```

Note on barcode reality: movie/TV metadata APIs (TMDB, OMDb) are **not** UPC-indexed — a barcode
gets you to a product title at best, sometimes not even that for older/regional DVDs. The
two-hop flow above (UPC→title, then title→rich metadata) is the practical approach; budget for
a manual-confirm step every time, and expect a non-trivial "not found" rate that routes to
US-3.2/US-3.3.

### 4.2 Manual title search → add (US-3.3–3.4)

```
[AddManual screen: text input]
        │  debounced keystrokes (React Query + a 300ms debounce)
        ▼
[MovieMetadataService.search(title)]  → TMDB /search/movie
        │  result list rendered as tappable cards (poster + year)
        ▼
[user taps a result]  → prefill edit form → user adjusts format/edition/notes
        ▼
[LibraryRepository.insert(...)]
```

If TMDB has no match at all, the same edit form opens fully blank (US-3.4).

### 4.3 Export/Import (US-5.3)

```
ExportImportService.export():
  1. Query all tables via Drizzle
  2. Serialize to a single JSON document { version, exportedAt, movies, people, credits, genres }
  3. Write to a temp file with expo-file-system
  4. Hand off via expo-sharing (Android's native share sheet — user picks Drive, email, etc.)

ExportImportService.import(fileUri):
  1. Read + JSON.parse
  2. Validate against the same schema shape (zod schema shared with export)
  3. Upsert into SQLite inside a transaction
```

### 4.4 Optional Google Drive sync (US-6.1–6.3)

Kept intentionally simple — this is a backup/restore mechanism, not real-time multi-device sync.

```
1. User opts in from Settings → expo-auth-session runs Google OAuth (Drive scope:
   drive.appdata — a hidden per-app folder Drive provides; the user never sees random files
   cluttering their normal Drive).
2. "Back up now" → runs the same export JSON as 4.3 → PUT to Drive REST API
   (files.create/update against appDataFolder).
3. "Restore" → GET latest file from appDataFolder → run the same import path as 4.3.
4. Conflict check: before overwriting, compare local `exportedAt` timestamp stored in a
   Zustand/settings table against the remote file's modifiedTime. If remote is newer than the
   last local backup timestamp the app itself wrote, prompt the user (keep local / keep
   remote) rather than silently overwriting — satisfies US-6.3 without building real
   merge/conflict-resolution logic.
```

This deliberately avoids a custom backend: `drive.appdata` scope means no server you have to
run or pay for, and the user authenticates with an account they already have (satisfies the
"no login for core app, optional sync piggybacks on existing account" goal).

---

## 5. External APIs

| API | Purpose | Notes |
|---|---|---|
| **TMDB** (themoviedb.org) | Title search, posters, cast/crew, genres | Free API key, generous rate limits, well-documented REST + images CDN |
| **UPCitemdb** (or similar UPC DB) | Barcode → product title | Free tier is rate-limited (~100 req/day); fine for personal use, validate early |
| **Google Drive REST API** | Optional backup file storage | `drive.appdata` scope keeps it invisible/sandboxed in the user's Drive |

Both TMDB and the UPC lookup are called through a thin service wrapper (not scattered
`fetch` calls) so swapping providers later (e.g., OMDb as a TMDB fallback) means editing one
file.

---

## 6. Suggested Folder Structure

```
app/
  screens/
    HomeScreen.tsx
    SearchScreen.tsx
    MovieDetailScreen.tsx
    ScanScreen.tsx
    AddManualScreen.tsx
    SettingsScreen.tsx
  components/
    PosterCard.tsx
    CarouselRow.tsx
    FilterSheet.tsx
  db/
    schema.ts
    client.ts             // expo-sqlite + drizzle setup
    repositories/
      libraryRepository.ts
  services/
    movieMetadataService.ts   // TMDB client
    barcodeLookupService.ts   // UPC client
    exportImportService.ts
    cloudSyncService.ts       // Google Drive
  stores/
    useLibraryFilterStore.ts  // Zustand: active search/filter state
    useSettingsStore.ts
  navigation/
    RootNavigator.tsx
  types/
    movie.ts
App.tsx
```

---

## 7. Build Phases (maps to the epics)

1. **Foundation** — Expo project scaffold, navigation shell, SQLite + Drizzle schema/migrations,
   empty-state Home screen.
2. **Manual add + browse** (US-3.3/3.4, Epic 1) — TMDB search integration, add/edit form,
   poster grid on Home. Gets you a usable app before barcode complexity.
3. **Search & filter** (Epic 2) — search bar, filter sheet querying the normalized
   people/genres tables.
4. **Barcode scanning** (Epic 3) — expo-camera scan screen, UPC lookup service, confirm-match
   flow, duplicate detection.
5. **Local backup** (US-5.3) — export/import JSON, wired to Android share sheet.
6. **Cloud sync** (Epic 6) — Google OAuth, Drive appdata read/write, conflict prompt.
7. **Polish** (Epic 7) — dark theme, stats screen, image caching tune-up, empty/error states.

---

## 8. Things to Validate Early (spike before committing)

- **UPC lookup coverage**: pull a handful of real DVD barcodes from your own shelf and test
  them against UPCitemdb's free tier before building the full flow — this is the biggest
  "does this actually work" unknown in the whole app.
- **TMDB match quality for older/obscure titles**: confirm search relevance is good enough
  that the confirm-match UI isn't fighting bad results constantly.
- **FlashList performance** with a few hundred local poster images, to confirm scrolling stays
  smooth before investing in the full carousel UI.
