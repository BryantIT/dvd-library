import type { movies } from '../db/schema';

export type Movie = typeof movies.$inferSelect;
