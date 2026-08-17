import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const movies = sqliteTable('movies', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  year: integer('year'),
  overview: text('overview'),
  posterUrl: text('poster_url'),
  runtimeMinutes: integer('runtime_minutes'),
  rating: real('rating'),
  format: text('format'),
  edition: text('edition'),
  condition: text('condition'),
  location: text('location'),
  barcode: text('barcode'),
  tmdbId: integer('tmdb_id'),
  isWishlist: integer('is_wishlist', { mode: 'boolean' }).notNull().default(false),
  dateAdded: integer('date_added', { mode: 'timestamp' }).notNull(),
});

export const people = sqliteTable('people', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
});

export const movieCredits = sqliteTable('movie_credits', {
  id: text('id').primaryKey(),
  movieId: text('movie_id').notNull(),
  personId: text('person_id').notNull(),
  role: text('role').notNull(), // 'actor' | 'director'
  character: text('character'),
});

export const genres = sqliteTable('genres', {
  id: integer('id').primaryKey(), // TMDB genre id, reused as-is
  name: text('name').notNull(),
});

export const movieGenres = sqliteTable('movie_genres', {
  id: text('id').primaryKey(),
  movieId: text('movie_id').notNull(),
  genreId: integer('genre_id').notNull(),
});
