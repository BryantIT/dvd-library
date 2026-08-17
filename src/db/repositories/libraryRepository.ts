import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../client';
import { movies, genres, movieGenres, people, movieCredits } from '../schema';

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function insertTestMovie() {
  const testMovie = {
    id: generateId(),
    title: `Test Movie ${new Date().toLocaleTimeString()}`,
    year: 1999,
    format: 'DVD',
    isWishlist: false,
    dateAdded: new Date(),
  };
  await db.insert(movies).values(testMovie);
  return testMovie;
}

export async function getAllMovies() {
  return db.select().from(movies).all();
}

export type NewMovieCredit = {
  tmdbPersonId: number;
  name: string;
  role: 'actor' | 'director';
  character?: string;
};

export type NewMovieGenre = {
  id: number;
  name: string;
};

export type NewMovieInput = {
  title: string;
  year?: number | null;
  overview?: string | null;
  posterUrl?: string | null;
  runtimeMinutes?: number | null;
  format?: string | null;
  edition?: string | null;
  condition?: string | null;
  location?: string | null;
  barcode?: string | null;
  tmdbId?: number | null;
  genres?: NewMovieGenre[];
  credits?: NewMovieCredit[];
};

export async function insertMovie(input: NewMovieInput): Promise<string> {
  const movieId = generateId();

  await db.insert(movies).values({
    id: movieId,
    title: input.title,
    year: input.year ?? null,
    overview: input.overview ?? null,
    posterUrl: input.posterUrl ?? null,
    runtimeMinutes: input.runtimeMinutes ?? null,
    format: input.format ?? null,
    edition: input.edition ?? null,
    condition: input.condition ?? null,
    location: input.location ?? null,
    barcode: input.barcode ?? null,
    tmdbId: input.tmdbId ?? null,
    isWishlist: false,
    dateAdded: new Date(),
  });

  for (const genre of input.genres ?? []) {
    await db.insert(genres).values(genre).onConflictDoNothing();
    await db.insert(movieGenres).values({
      id: generateId(),
      movieId,
      genreId: genre.id,
    });
  }

  for (const credit of input.credits ?? []) {
    const personId = `tmdb-${credit.tmdbPersonId}`;
    await db.insert(people).values({ id: personId, name: credit.name }).onConflictDoNothing();
    await db.insert(movieCredits).values({
      id: generateId(),
      movieId,
      personId,
      role: credit.role,
      character: credit.character ?? null,
    });
  }

  return movieId;
}

export type DuplicateMovie = {
  id: string;
  title: string;
  format: string | null;
  year: number | null;
  posterUrl: string | null;
};

export async function findMoviesByTitle(title: string): Promise<DuplicateMovie[]> {
  const normalized = title.trim().toLowerCase();
  if (!normalized) return [];

  const all = await db
    .select({
      id: movies.id,
      title: movies.title,
      format: movies.format,
      year: movies.year,
      posterUrl: movies.posterUrl,
    })
    .from(movies)
    .all();

  return all.filter((movie) => movie.title.trim().toLowerCase() === normalized);
}

export async function getRecentMovies(limit = 20) {
  return db.select().from(movies).orderBy(desc(movies.dateAdded)).limit(limit).all();
}

export async function getAllMoviesSortedByTitle() {
  return db.select().from(movies).orderBy(asc(movies.title)).all();
}

export type GenreRow = {
  genre: { id: number; name: string };
  movies: (typeof movies.$inferSelect)[];
};

export async function getMoviesByGenre(): Promise<GenreRow[]> {
  const allGenres = await db.select().from(genres).all();
  const rows: GenreRow[] = [];

  for (const genre of allGenres) {
    const moviesInGenre = await db
      .select({ movie: movies })
      .from(movieGenres)
      .innerJoin(movies, eq(movieGenres.movieId, movies.id))
      .where(eq(movieGenres.genreId, genre.id))
      .orderBy(asc(movies.title))
      .all();

    if (moviesInGenre.length > 0) {
      rows.push({ genre, movies: moviesInGenre.map((row) => row.movie) });
    }
  }

  return rows;
}

export async function getMovieById(id: string) {
  const rows = await db.select().from(movies).where(eq(movies.id, id)).all();
  return rows[0] ?? null;
}

export type MovieCreditWithPerson = {
  id: string;
  personId: string;
  name: string;
  role: string;
  character: string | null;
};

export async function getMovieCredits(movieId: string): Promise<MovieCreditWithPerson[]> {
  return db
    .select({
      id: movieCredits.id,
      personId: movieCredits.personId,
      name: people.name,
      role: movieCredits.role,
      character: movieCredits.character,
    })
    .from(movieCredits)
    .innerJoin(people, eq(movieCredits.personId, people.id))
    .where(eq(movieCredits.movieId, movieId))
    .all();
}

export async function getMovieGenreNames(movieId: string): Promise<string[]> {
  const rows = await db
    .select({ name: genres.name })
    .from(movieGenres)
    .innerJoin(genres, eq(movieGenres.genreId, genres.id))
    .where(eq(movieGenres.movieId, movieId))
    .all();
  return rows.map((r) => r.name);
}

export type UpdateMovieInput = {
  title?: string;
  year?: number | null;
  format?: string | null;
  edition?: string | null;
  condition?: string | null;
  location?: string | null;
};

export async function updateMovie(id: string, input: UpdateMovieInput) {
  await db.update(movies).set(input).where(eq(movies.id, id));
}

export async function deleteMovie(id: string) {
  await db.delete(movieCredits).where(eq(movieCredits.movieId, id));
  await db.delete(movieGenres).where(eq(movieGenres.movieId, id));
  await db.delete(movies).where(eq(movies.id, id));
}

export type SearchableMovie = {
  movie: typeof movies.$inferSelect;
  genreIds: number[];
  genreNames: string[];
  actorIds: string[];
  actorNames: string[];
  directorIds: string[];
  directorNames: string[];
};

export async function getSearchableLibrary(): Promise<SearchableMovie[]> {
  const [allMovies, allMovieGenres, allCredits] = await Promise.all([
    db.select().from(movies).all(),
    db
      .select({ movieId: movieGenres.movieId, genreId: movieGenres.genreId, genreName: genres.name })
      .from(movieGenres)
      .innerJoin(genres, eq(movieGenres.genreId, genres.id))
      .all(),
    db
      .select({
        movieId: movieCredits.movieId,
        personId: movieCredits.personId,
        name: people.name,
        role: movieCredits.role,
      })
      .from(movieCredits)
      .innerJoin(people, eq(movieCredits.personId, people.id))
      .all(),
  ]);

  return allMovies.map((movie) => {
    const mg = allMovieGenres.filter((g) => g.movieId === movie.id);
    const mc = allCredits.filter((c) => c.movieId === movie.id);
    const actors = mc.filter((c) => c.role === 'actor');
    const directors = mc.filter((c) => c.role === 'director');

    return {
      movie,
      genreIds: mg.map((g) => g.genreId),
      genreNames: mg.map((g) => g.genreName),
      actorIds: actors.map((c) => c.personId),
      actorNames: actors.map((c) => c.name),
      directorIds: directors.map((c) => c.personId),
      directorNames: directors.map((c) => c.name),
    };
  });
}

export type FilterOptionPerson = { id: string; name: string };

export async function getFilterOptions() {
  const [allGenres, creditRows] = await Promise.all([
    db.select().from(genres).orderBy(asc(genres.name)).all(),
    db
      .select({ personId: movieCredits.personId, name: people.name, role: movieCredits.role })
      .from(movieCredits)
      .innerJoin(people, eq(movieCredits.personId, people.id))
      .all(),
  ]);

  const actorsMap = new Map<string, string>();
  const directorsMap = new Map<string, string>();
  for (const row of creditRows) {
    if (row.role === 'actor') actorsMap.set(row.personId, row.name);
    if (row.role === 'director') directorsMap.set(row.personId, row.name);
  }

  const toSortedArray = (map: Map<string, string>): FilterOptionPerson[] =>
    [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));

  return {
    genres: allGenres,
    actors: toSortedArray(actorsMap),
    directors: toSortedArray(directorsMap),
  };
}
