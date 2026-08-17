# DVD Library App — User Stories

## Vision
An Android app for tracking a personal physical DVD/Blu-ray collection. Browse it like Netflix
(posters, carousels, search, filters), add discs fast via barcode scan or manual title lookup,
keep everything local with no account required, and optionally back up to cloud storage the
user already has (e.g., Google Drive).

Primary use case: standing in a store, unsure if you already own a title — open the app,
search or scan, get an instant answer.

---

## Epic 1: Library Browsing (Netflix-style UI)

**US-1.1 — Home browse view**
As a user, I want to open the app to a poster-grid/carousel home screen (e.g., "Recently
Added," "All Movies," "TV Shows," "By Genre" rows) so I can browse my collection visually,
similar to Netflix.
- Acceptance: Home screen loads without login; rows scroll horizontally; posters shown as
  primary visual; tapping a poster opens the detail view.

**US-1.2 — Movie/show detail view**
As a user, I want to tap a title to see full details (poster/cover art, synopsis, cast,
director, genre, runtime, release year, format — DVD/Blu-ray/4K) so I can confirm it's the
exact edition I own.
- Acceptance: Detail view shows all stored metadata plus any user notes (e.g., disc condition,
  storage location/shelf).

**US-2.3 — Smooth scrolling/paging**
As a user, I want to slide/swipe through results in horizontally and vertically scrolling
lists so browsing feels fluid on a touchscreen.
- Acceptance: Lists support fling/swipe gestures; large libraries (500+ titles) scroll without
  jank (virtualized/lazy-loaded lists).

**US-1.4 — Sort options**
As a user, I want to sort my library (title A–Z, date added, release year, rating) so I can
view it in the order that's useful to me.

---

## Epic 2: Search & Filter

**US-2.1 — Quick search**
As a user, I want to search my library by title (with fuzzy/partial matching) so I can quickly
answer "do I own this?" while standing in a store.
- Acceptance: Search returns results as I type; partial and misspelled titles still surface
  close matches.

**US-2.2 — Filter by metadata**
As a user, I want to filter my library by actor, director, genre, year, and format so I can
narrow results (e.g., "everything with this actor").
- Acceptance: Filters can be combined (e.g., genre + actor); filter panel accessible from the
  browse/search screen; results update live.

**US-2.3 — "Do I own this?" fast path**
As a user, I want a prominent search bar always accessible so that answering "do I already own
this DVD" takes only a couple of taps.
- Acceptance: Search accessible within one tap from home; result clearly indicates
  owned/not-owned status.

---

## Epic 3: Adding to the Library

**US-3.1 — Barcode scanning**
As a user, I want to scan a DVD's UPC/barcode with my phone camera to add it to my library
automatically, so I don't have to type anything.
- Acceptance: Camera opens a scan view; on successful scan, app looks up the barcode against a
  UPC/movie database and pre-fills title, cover art, and metadata for confirmation before
  saving.

**US-3.2 — Barcode lookup fallback**
As a user, if a scanned barcode isn't found in the free database, I want to be prompted to
search by title manually instead, so a failed scan doesn't dead-end me.
- Acceptance: On lookup miss, app shows a clear "not found" message with a button to manual
  entry, ideally pre-populating the raw barcode for reference/reporting.

**US-3.3 — Manual entry via title search**
As a user, I want to type in a movie title and get matching results from a free online movie
database (e.g., TMDB/OMDb) so I can pick the correct title/edition without typing all the
metadata myself.
- Acceptance: Typing a title queries the API; results show poster + year + brief info to
  disambiguate; selecting one pre-fills a new library entry for review/save.

**US-3.4 — Manual metadata entry/edit**
As a user, I want to manually add or edit fields (title, year, format, notes, condition,
location) in case the API has no match or I want to fully customize an entry.
- Acceptance: Fully blank entry can be created and saved; existing entries (from scan or API)
  remain editable after saving.

**US-3.5 — Duplicate detection**
As a user, I want to be warned if I try to add a title I already own, so I don't accidentally
create duplicate entries.
- Acceptance: On save, app checks for existing matching title/edition and prompts
  confirm-anyway vs. cancel.

**US-3.6 — Batch/quick-add scanning mode**
As a user, I want to scan multiple discs back-to-back without returning to a menu each time, so
I can quickly catalog a shelf of DVDs.
- Acceptance: After confirming one scanned item, camera view re-opens automatically for the
  next scan.

---

## Epic 4: Library Management

**US-4.1 — Edit entry**
As a user, I want to edit any saved entry's details so I can correct mistakes or add personal
notes later.

**US-4.2 — Delete/remove entry**
As a user, I want to remove a title from my library (e.g., after selling/losing a disc) so my
collection stays accurate.
- Acceptance: Delete requires a confirmation step to prevent accidental loss.

**US-4.3 — Mark format/edition details**
As a user, I want to record which edition I own (special edition, director's cut, disc region,
DVD vs. Blu-ray vs. 4K) since barcode/title lookups can return the wrong edition.

**US-4.4 — Wishlist / "want to own" list**
As a user, I want to optionally mark titles I don't yet own as "wishlist" so I can track what
to look for, separate from my actual collection.

---

## Epic 5: Local Data & Privacy

**US-5.1 — No login required**
As a user, I want the app fully usable offline with no account/login, so setup is instant and
my data stays private by default.
- Acceptance: All core features (add, browse, search, filter) work with zero network access
  after initial API/barcode lookups; no forced sign-in screen at launch.

**US-5.2 — Local persistent storage**
As a user, I want my library data stored locally on my device so it persists across app
restarts and isn't dependent on any server.
- Acceptance: Data survives app restart/device reboot; stored in an on-device database.

**US-5.3 — Local backup/restore file**
As a user, I want to export my library to a single file (and re-import it) so I can manually
back it up or move it to a new phone without any cloud account.
- Acceptance: Export produces a portable file (e.g., JSON) the user can save anywhere via
  Android's share/save sheet; import restores from that file.

---

## Epic 6: Optional Cloud Sync

**US-6.1 — Sync to user's own cloud storage**
As a user, I want to optionally back up/sync my library to a cloud storage account I already
have (e.g., Google Drive) so I have an off-device backup without the app hosting my data on
its own servers.
- Acceptance: Sync is opt-in and off by default; uses the provider's standard file storage
  (e.g., Google Drive "App Data" or a visible folder), not a proprietary backend; user can
  disable/unlink at any time.

**US-6.2 — Cross-device restore**
As a user, I want to restore my library from my cloud backup on a new/different device so I
don't lose my collection if I switch phones.
- Acceptance: On fresh install, user can optionally connect their cloud account and pull the
  most recent backup file.

**US-6.3 — Sync conflict handling**
As a user, if I've made changes on two devices before syncing, I want to be warned about
conflicts rather than silently losing data.
- Acceptance: App detects divergent local vs. cloud versions and prompts user to choose
  (keep local, keep cloud, or merge) rather than auto-overwriting.

---

## Epic 7: App Settings & Quality of Life

**US-7.1 — Choice of metadata source**
As a user, I want to know/optionally choose which free movie API is used (e.g., TMDB) so I
understand data provenance and can work around outages or rate limits.

**US-7.2 — Offline-first API caching**
As a user, I want fetched cover art/metadata cached locally after first lookup so my library
still displays fully when I'm offline later.

**US-7.3 — Dark theme**
As a user, I want a dark, Netflix-like theme by default so browsing at night or in a store
aisle is visually comfortable.

**US-7.4 — Library stats**
As a user, I want a simple stats view (total titles, total by genre/format) so I can see the
size/makeup of my collection at a glance.

---

## Non-Functional Notes
- **Target platform:** Android (native or cross-platform framework — TBD).
- **Metadata API candidates:** TMDB (The Movie Database) and OMDb both offer free tiers with
  title search; barcode-to-title lookup may require a separate UPC database (e.g.,
  UPCitemdb) since movie APIs generally aren't barcode-indexed — worth validating early.
- **Local DB:** on-device relational store (e.g., Room/SQLite) recommended for filter/search
  performance at collection scale.
- **Cloud sync:** should target a format/location the user already controls (a file in their
  Drive), not a custom backend requiring its own login — keeping "no login needed" true for
  the core app while sync piggybacks on an account the user already has.
