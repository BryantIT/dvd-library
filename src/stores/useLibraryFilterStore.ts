import { create } from 'zustand';
import type { SortOption } from '../utils/sortMovies';

export type OwnershipFilter = 'all' | 'owned' | 'wishlist';

type LibraryFilterState = {
  query: string;
  genreIds: number[];
  actorIds: string[];
  directorIds: string[];
  ownership: OwnershipFilter;
  sortBy: SortOption;
  setQuery: (query: string) => void;
  toggleGenre: (id: number) => void;
  toggleActor: (id: string) => void;
  toggleDirector: (id: string) => void;
  setOwnership: (ownership: OwnershipFilter) => void;
  setSortBy: (sortBy: SortOption) => void;
  clearFilters: () => void;
};

const toggle = <T,>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export const useLibraryFilterStore = create<LibraryFilterState>((set) => ({
  query: '',
  genreIds: [],
  actorIds: [],
  directorIds: [],
  ownership: 'all',
  sortBy: 'title',
  setQuery: (query) => set({ query }),
  toggleGenre: (id) => set((s) => ({ genreIds: toggle(s.genreIds, id) })),
  toggleActor: (id) => set((s) => ({ actorIds: toggle(s.actorIds, id) })),
  toggleDirector: (id) => set((s) => ({ directorIds: toggle(s.directorIds, id) })),
  setOwnership: (ownership) => set({ ownership }),
  setSortBy: (sortBy) => set({ sortBy }),
  clearFilters: () => set({ genreIds: [], actorIds: [], directorIds: [], ownership: 'all' }),
}));
