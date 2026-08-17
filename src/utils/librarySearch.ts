import type { SearchableMovie } from '../db/repositories/libraryRepository';
import { titleMatchScore } from './fuzzyMatch';
import type { OwnershipFilter } from '../stores/useLibraryFilterStore';

export type LibraryFilters = {
  query: string;
  genreIds: number[];
  actorIds: string[];
  directorIds: string[];
  ownership: OwnershipFilter;
};

const hasIntersection = (selected: (string | number)[], present: (string | number)[]) =>
  selected.length === 0 || selected.some((id) => present.includes(id));

export function filterAndSearchLibrary(
  items: SearchableMovie[],
  filters: LibraryFilters
): SearchableMovie[] {
  const filtered = items.filter(
    (item) =>
      hasIntersection(filters.genreIds, item.genreIds) &&
      hasIntersection(filters.actorIds, item.actorIds) &&
      hasIntersection(filters.directorIds, item.directorIds) &&
      (filters.ownership === 'all' ||
        (filters.ownership === 'wishlist' ? item.movie.isWishlist : !item.movie.isWishlist))
  );

  if (!filters.query.trim()) return filtered;

  return filtered
    .map((item) => ({ item, score: titleMatchScore(filters.query, item.movie.title) }))
    .filter((entry): entry is { item: SearchableMovie; score: number } => entry.score !== null)
    .sort((a, b) => a.score - b.score)
    .map((entry) => entry.item);
}
