# DVD Library App — Development Phases

Companion to [USER_STORIES.md](./USER_STORIES.md) and [ARCHITECTURE.md](./ARCHITECTURE.md).

Each phase below is small enough to build, run on a real/emulated Android device, and verify
before moving to the next. Nothing is "wired up but untestable" — every phase ends with
something you can tap through. Phases are meant to be done **in order**; each one assumes the
previous phases work.

Legend: **Goal** (why this phase exists) · **Build** (what you'll create) · **Test it**
(concrete steps to verify on-device) · **Done when** (exit criteria before moving on).

---

## Phase 0 — Environment & Project Scaffold

**Goal:** Get a blank Expo app running on your Android phone. Prove the toolchain works before
writing any app logic.

**Build:**
- Install Node, `npx create-expo-app` with the TypeScript template.
- Install Expo Go on your Android phone (or set up an emulator via Android Studio).
- Default starter screen only — no custom code yet.

**Test it:**
- Run `npx expo start`, scan the QR code with Expo Go, confirm the default screen loads on
  your phone.
- Edit the default text, save, confirm live reload updates on the phone within a couple
  seconds.

**Done when:** You can edit a file and see the change on your physical Android phone without a
rebuild.

---

## Phase 1 — Navigation Shell (Empty Screens)

**Goal:** All the app's screens exist and are reachable, before any of them do anything real.

**Build:**
- Install React Navigation (native-stack + bottom-tabs).
- Create empty placeholder screens: Home, Search, Scan, Settings (bottom tabs), plus
  MovieDetail and AddManual (pushed from Home/Search via stack nav).
- Each placeholder just renders its own name as text.

**Test it:**
- Tap through every tab and every navigation link on the phone; confirm each screen shows the
  right placeholder text and back-navigation works.

**Done when:** Every screen from the architecture doc's folder structure exists and is
navigable, even though none have real content yet.

---

## Phase 2 — Local Database (SQLite + Drizzle)

**Goal:** Persistent local storage exists and can be read/written, independent of any UI.

**Build:**
- Add `expo-sqlite` + Drizzle ORM, define the schema from ARCHITECTURE.md §3
  (`movies`, `people`, `movieCredits`, `genres`, `movieGenres`).
- Set up migrations so the schema is created on first app launch.
- On the Settings screen (temporary), add a debug button: "Insert test movie" that writes one
  hardcoded row, and "Log all movies" that dumps the `movies` table to console.

**Test it:**
- Tap "Insert test movie" → tap "Log all movies" → confirm the row appears in the Metro
  console log.
- Force-close and reopen the app → tap "Log all movies" again → confirm the row **persisted**
  (this is the actual thing being tested — real device storage, not in-memory state).

**Done when:** Data survives an app restart. Remove the debug buttons once confirmed (or leave
behind a `#if __DEV__` guard).

---

## Phase 3 — Manual Add via TMDB Search

**Goal:** The core "search a title, get real metadata, save it" loop works end to end. This is
the single most important phase — it's the app's first real value delivered (US-3.3, US-3.4).

**Build:**
- Get a free TMDB API key.
- `movieMetadataService.ts`: `search(title)` and `getDetails(tmdbId)` wrapping TMDB's REST API.
- AddManual screen: text input → debounced search → tappable result cards (poster + year) →
  selecting one shows an editable form (format, edition, condition, location) → Save writes to
  SQLite via the Phase 2 schema (movie + credits + genres).

**Test it:**
- On your phone, type a movie title you actually own, confirm real poster/results appear from
  TMDB.
- Select one, fill in format/notes, save.
- Force-close and reopen the app; use the Phase 2 debug log (or a quick temporary list) to
  confirm the saved movie, its cast, and its genres are all in SQLite correctly.
- Try a nonsense title with no TMDB matches → confirm you land on a blank manual-entry form
  instead of an error/crash (US-3.4).

**Done when:** You've added at least 3 real movies you own, end to end, and they persist.

---

## Phase 4 — Home Browse Screen (Real Data)

**Goal:** See your actual library rendered Netflix-style — the first time the app "looks like
the app."

**Build:**
- `PosterCard` and `CarouselRow` components.
- Home screen queries SQLite (via React Query wrapping the repository) and renders real rows:
  "Recently Added," "All Movies," grouped-by-genre rows.
- Swap in FlashList for the scrolling rows.

**Test it:**
- Confirm the movies added in Phase 3 appear with correct posters/titles.
- Add a couple more titles via AddManual, pull-to-refresh (or auto-refresh via React Query
  cache invalidation) on Home, confirm new titles show up.
- Scroll performance check: bulk-insert ~50 dummy rows (temporary debug script) and confirm
  scrolling stays smooth.

**Done when:** Home reflects real SQLite data live, and scrolling feels good with a
realistically-sized library.

---

## Phase 5 — Movie Detail Screen

**Goal:** Tapping a poster shows full info — closes the loop on "is this the edition I own?"

**Build:**
- MovieDetail screen pulls one movie + its credits + genres from SQLite by id.
- Displays poster, synopsis, cast, director, genre, runtime, year, format/edition, and your
  notes (condition/location).
- Edit and Delete actions (US-4.1/4.2), delete requires a confirm dialog.

**Test it:**
- From Home, tap into 2–3 different movies, confirm all fields render correctly, including the
  format/edition/notes you entered manually.
- Edit a field (e.g., add a "top shelf" location note), save, back out, re-enter — confirm the
  edit persisted.
- Delete a test entry, confirm the confirmation dialog appears, confirm it's gone from Home
  after deleting.

**Done when:** Full view/edit/delete loop works on real entries.

---

## Phase 6 — Search & Filter

**Goal:** The actual "do I own this?" fast path (US-2.1–2.3) and metadata filtering (actor/
director/genre).

**Build:**
- Search screen/bar: live-search against SQLite `movies.title` (LIKE query) as you type.
- FilterSheet: multi-select filters against the normalized `people` (actor/director) and
  `genres` tables, combinable with AND logic.
- Zustand store to hold active search/filter state across the screen.

**Test it:**
- Search a partial/misspelled title of something you added, confirm it still surfaces.
- Search a title you have *not* added, confirm a clear "not in your library" empty state (this
  is the actual store-aisle use case — it must be unambiguous).
- Apply an actor filter + a genre filter together, confirm results match both.

**Done when:** You can answer "do I own this?" and "show me everything with this actor" in
under a couple of taps, from real data.

---

## Phase 7 — Barcode Scanning

**Goal:** Add a disc without typing anything (US-3.1), with a clean fallback when it fails
(US-3.2).

**Build:**
- Scan screen using `expo-camera`'s barcode scanning, camera permission handling.
- `barcodeLookupService.ts` wrapping a UPC database (e.g., UPCitemdb free tier).
- On successful UPC→title lookup, feed the guessed title into the same TMDB search + confirm
  flow from Phase 3.
- On lookup miss, route to AddManual with a clear "barcode not found, search manually" message.
- Batch mode: after saving one scanned item, camera reopens automatically for the next
  (US-3.6).

**Test it:**
- **Before building the confirm/save UI**, do a quick spike: scan 5–10 real barcodes off DVDs
  you own and log the raw UPC lookup results to console, to see real hit/miss rates against
  the free tier (flagged as a risk in ARCHITECTURE.md §8 — validate before investing further).
- Scan a barcode that resolves: confirm it flows into the TMDB confirm screen with a
  reasonable pre-filled guess.
- Scan a barcode that doesn't resolve: confirm you land cleanly on manual entry, not an error
  screen.
- Scan 3 discs back-to-back in batch mode without returning to a menu.

**Done when:** You've added at least 5 real discs purely by scanning, with the miss path
verified at least once.

---

## Phase 8 — README & License

**Goal:** Make the project legible to someone (including future-you) who only has the repo —
what it is, how to run it, how to get your own TMDB key, and what they're allowed to do with
it — before any more features get layered on.

**Build:**
- `README.md` at the repo root covering: what the app does (one paragraph, pulled from the
  Vision section of `docs/USER_STORIES.md`), current status/feature list, prerequisites (Node,
  a phone with Expo Go, a free TMDB account), install steps (clone, `npm install`, get a TMDB
  API key and drop it in `.env` per `.env.example`, `npx expo start`, scan the QR with Expo
  Go), and links out to `docs/USER_STORIES.md`, `docs/ARCHITECTURE.md`, and this phases doc.
- Replace the placeholder `LICENSE` file (leftover MIT license from the Expo scaffold) with a
  license that permits personal/noncommercial use and forbids commercial use —
  PolyForm Noncommercial License 1.0.0.

**Test it:**
- Follow your own README's install steps from scratch (or hand the repo to someone else) and
  confirm you can get the app running on a phone using nothing but the README.
- Confirm the TMDB key instructions actually match the current TMDB signup/API flow, and that
  `.env.example` matches what the README tells someone to create.

**Done when:** A stranger with just this repo and a TMDB account could get the app running on
their own phone, and knows exactly what they're allowed to do with the code.

---

## Phase 9 — Duplicate Detection

**Goal:** Don't let the same disc get added twice (US-3.5) — increasingly important once
barcode scanning makes adding fast.

**Build:**
- On save (from either AddManual or the barcode-confirm flow), check SQLite for an existing
  movie with matching title (+ format, if you want format-level distinction) before inserting.
- If a match is found, show a "you already own this" prompt with options: view existing entry,
  or add anyway (for legitimately owning two copies/editions).

**Test it:**
- Add a movie, then try to add the exact same title again → confirm the warning appears.
- Choose "add anyway" → confirm both entries now exist.
- Choose "view existing" → confirm it navigates to the original entry.

**Done when:** Re-adding a known title always triggers the prompt; intentional duplicates are
still possible when the user overrides.

---

## Phase 10 — Local Backup (Export/Import)

**Goal:** Data can leave the device manually, with zero cloud dependency (US-5.3) — this is
your safety net before touching cloud sync.

**Build:**
- `exportImportService.ts`: serialize all tables to one JSON file, write via
  `expo-file-system`, hand off via `expo-sharing`.
- Import: pick a JSON file, validate its shape, upsert into SQLite in a transaction.
- Settings screen buttons: "Export Library" / "Import Library."

**Test it:**
- Export on your phone, confirm the Android share sheet opens and you can save the file
  somewhere (e.g., a Files app or send to yourself).
- Wipe the app's data (uninstall/reinstall, or clear app storage in Android settings) to
  simulate a fresh device.
- Import the previously exported file, confirm your full library — including credits and
  genres — comes back correctly.

**Done when:** A full export → wipe → import round-trip reproduces your library exactly.

---

## Phase 11 — Optional Cloud Sync (Google Drive) — *deferred stretch goal*

**Status:** Deferred. Local export/import (Phase 10) already covers off-device backup, so this
is on hold indefinitely and Phase 12 (Polish) proceeds without it. Revisit only if the OAuth
setup and Drive API work sound worth it later.

**Goal:** Off-device backup using an account the user already has, fully opt-in (Epic 6).

**Build:**
- Google OAuth via `expo-auth-session`, requesting the `drive.appdata` scope only.
- "Back up now" reuses the Phase 10 export, PUTs it to the Drive `appDataFolder`.
- "Restore" GETs the latest file from `appDataFolder`, reuses the Phase 10 import.
- Conflict check per ARCHITECTURE.md §4.4 (compare local vs. remote timestamps, prompt if
  remote is newer than expected).

**Test it:**
- Connect a Google account from Settings, confirm the OAuth consent screen shows only Drive
  appdata access (not full Drive).
- Back up, then check (via Google's "Manage Apps" storage page, since appdata files aren't
  visible in the normal Drive UI) that a file exists.
- Simulate the two-device conflict: back up from the app, manually make a local change,
  restore — confirm you're prompted rather than silently overwritten.
- Disconnect the account from Settings, confirm the app still works fully offline afterward.

**Done when:** Backup/restore round-trips through Drive, sync stays fully optional, and
disconnecting doesn't break core functionality.

---

## Phase 12 — Polish

**Goal:** The quality-of-life items from Epic 7 — nice to have, deliberately last since none
of them block core usability.

**Build:**
- Dark theme (default).
- Wishlist flag + a simple toggle/filter for it (US-4.4).
- Library stats screen (total titles, breakdown by genre/format).
- Empty states, error states, loading skeletons wherever still missing.
- Sort options on Home/Search (title, date added, year, rating).

**Test it:**
- Walk through every screen checking dark-theme rendering.
- Mark a couple of entries as wishlist, confirm they're filterable separately from owned
  titles.
- Check stats numbers against a manual count of your real library.

**Done when:** The app feels finished, not just functional.

---

## Suggested Cadence

Don't start a phase until the previous one's "Done when" is genuinely true on your physical
device — resist stacking phases just because the code compiles. Phase 3 is the one to slow
down on: it's the first time real external data flows into the app, and mistakes in the
service-layer pattern there get copy-pasted into Phase 7's barcode service.
