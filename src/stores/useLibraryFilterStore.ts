import { create } from 'zustand';

type LibraryFilterState = {
  query: string;
  genreIds: number[];
  actorIds: string[];
  directorIds: string[];
  setQuery: (query: string) => void;
  toggleGenre: (id: number) => void;
  toggleActor: (id: string) => void;
  toggleDirector: (id: string) => void;
  clearFilters: () => void;
};

const toggle = <T,>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export const useLibraryFilterStore = create<LibraryFilterState>((set) => ({
  query: '',
  genreIds: [],
  actorIds: [],
  directorIds: [],
  setQuery: (query) => set({ query }),
  toggleGenre: (id) => set((s) => ({ genreIds: toggle(s.genreIds, id) })),
  toggleActor: (id) => set((s) => ({ actorIds: toggle(s.actorIds, id) })),
  toggleDirector: (id) => set((s) => ({ directorIds: toggle(s.directorIds, id) })),
  clearFilters: () => set({ genreIds: [], actorIds: [], directorIds: [] }),
}));
