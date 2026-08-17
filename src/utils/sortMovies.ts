import type { Movie } from '../types/movie';

export type SortOption = 'title' | 'dateAdded' | 'year' | 'rating';

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'title', label: 'Title' },
  { value: 'dateAdded', label: 'Date Added' },
  { value: 'year', label: 'Year' },
  { value: 'rating', label: 'Rating' },
];

export function sortMovies<T>(items: T[], sortBy: SortOption, getMovie: (item: T) => Movie): T[] {
  const sorted = [...items];
  sorted.sort((a, b) => {
    const movieA = getMovie(a);
    const movieB = getMovie(b);
    switch (sortBy) {
      case 'title':
        return movieA.title.localeCompare(movieB.title);
      case 'dateAdded':
        return movieB.dateAdded.getTime() - movieA.dateAdded.getTime();
      case 'year':
        return (movieB.year ?? 0) - (movieA.year ?? 0);
      case 'rating':
        return (movieB.rating ?? 0) - (movieA.rating ?? 0);
    }
  });
  return sorted;
}
