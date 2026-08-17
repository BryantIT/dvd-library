import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { db } from '../db/client';
import { movies, people, movieCredits, genres, movieGenres } from '../db/schema';

const EXPORT_VERSION = 1;

type ExportPayload = {
  version: number;
  exportedAt: string;
  movies: (typeof movies.$inferSelect)[];
  people: (typeof people.$inferSelect)[];
  movieCredits: (typeof movieCredits.$inferSelect)[];
  genres: (typeof genres.$inferSelect)[];
  movieGenres: (typeof movieGenres.$inferSelect)[];
};

export async function exportLibrary(): Promise<void> {
  const payload: ExportPayload = {
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    movies: await db.select().from(movies).all(),
    people: await db.select().from(people).all(),
    movieCredits: await db.select().from(movieCredits).all(),
    genres: await db.select().from(genres).all(),
    movieGenres: await db.select().from(movieGenres).all(),
  };

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }

  const file = new File(Paths.cache, `dvd-library-backup-${Date.now()}.json`);
  file.create({ overwrite: true });
  file.write(JSON.stringify(payload, null, 2));

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Export DVD Library backup',
  });
}

function isValidPayload(data: unknown): data is ExportPayload {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.version === 'number' &&
    Array.isArray(d.movies) &&
    Array.isArray(d.people) &&
    Array.isArray(d.movieCredits) &&
    Array.isArray(d.genres) &&
    Array.isArray(d.movieGenres)
  );
}

function reviveMovie(raw: ExportPayload['movies'][number]): typeof movies.$inferInsert {
  return {
    id: String(raw.id),
    title: String(raw.title),
    year: raw.year ?? null,
    overview: raw.overview ?? null,
    posterUrl: raw.posterUrl ?? null,
    runtimeMinutes: raw.runtimeMinutes ?? null,
    rating: raw.rating ?? null,
    format: raw.format ?? null,
    edition: raw.edition ?? null,
    condition: raw.condition ?? null,
    location: raw.location ?? null,
    barcode: raw.barcode ?? null,
    tmdbId: raw.tmdbId ?? null,
    isWishlist: Boolean(raw.isWishlist),
    // Dates cross the JSON boundary as ISO strings; revive before inserting
    // into the timestamp-mode column.
    dateAdded: new Date(raw.dateAdded),
  };
}

export type ImportResult = { moviesImported: number };

/** Returns null if the user cancelled the file picker. */
export async function importLibrary(): Promise<ImportResult | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
  if (picked.canceled || !picked.assets?.[0]) return null;

  const file = new File(picked.assets[0].uri);
  const raw = await file.text();

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('That file is not valid JSON.');
  }

  if (!isValidPayload(data)) {
    throw new Error('That file is not a valid DVD Library backup.');
  }

  db.transaction((tx) => {
    for (const genre of data.genres) {
      tx.insert(genres).values(genre).onConflictDoNothing().run();
    }
    for (const person of data.people) {
      tx.insert(people).values(person).onConflictDoNothing().run();
    }
    for (const rawMovie of data.movies) {
      const movie = reviveMovie(rawMovie);
      tx.insert(movies).values(movie).onConflictDoUpdate({ target: movies.id, set: movie }).run();
    }
    for (const credit of data.movieCredits) {
      tx.insert(movieCredits).values(credit).onConflictDoNothing().run();
    }
    for (const movieGenre of data.movieGenres) {
      tx.insert(movieGenres).values(movieGenre).onConflictDoNothing().run();
    }
  });

  return { moviesImported: data.movies.length };
}
