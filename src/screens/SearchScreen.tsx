import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View, Pressable } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSearchableLibrary } from '../db/repositories/libraryRepository';
import { filterAndSearchLibrary } from '../utils/librarySearch';
import { useLibraryFilterStore, type OwnershipFilter } from '../stores/useLibraryFilterStore';
import { SORT_OPTIONS, sortMovies } from '../utils/sortMovies';
import PosterCard from '../components/PosterCard';
import FilterSheet from '../components/FilterSheet';
import { colors } from '../theme/colors';

const OWNERSHIP_OPTIONS: { value: OwnershipFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'owned', label: 'Owned' },
  { value: 'wishlist', label: 'Wishlist' },
];

export default function SearchScreen() {
  const queryClient = useQueryClient();
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);

  const libraryQuery = useQuery({ queryKey: ['searchableLibrary'], queryFn: getSearchableLibrary });
  const { query, genreIds, actorIds, directorIds, ownership, sortBy, setQuery, setOwnership, setSortBy } =
    useLibraryFilterStore();

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['searchableLibrary'] });
    }, [queryClient])
  );

  const filtered = useMemo(
    () =>
      filterAndSearchLibrary(libraryQuery.data ?? [], {
        query,
        genreIds,
        actorIds,
        directorIds,
        ownership,
      }),
    [libraryQuery.data, query, genreIds, actorIds, directorIds, ownership]
  );

  // While actively searching, keep fuzzy-relevance order; sorting only
  // applies to plain browse/filter mode (no typed query).
  const isSearching = query.trim().length > 0;
  const results = isSearching ? filtered : sortMovies(filtered, sortBy, (item) => item.movie);

  const activeFilterCount = genreIds.length + actorIds.length + directorIds.length;
  const hasSearchedOrFiltered = isSearching || activeFilterCount > 0 || ownership !== 'all';

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Search your library…"
          placeholderTextColor={colors.textFaint}
          value={query}
          onChangeText={setQuery}
        />
        <Pressable style={styles.filterButton} onPress={() => setFilterSheetVisible(true)}>
          <Text style={styles.filterButtonText}>
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </Pressable>
      </View>

      <View style={styles.chipRow}>
        {OWNERSHIP_OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            style={[styles.chip, ownership === opt.value && styles.chipSelected]}
            onPress={() => setOwnership(opt.value)}
          >
            <Text style={[styles.chipText, ownership === opt.value && styles.chipTextSelected]}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {!isSearching && hasSearchedOrFiltered && (
        <View style={styles.chipRow}>
          <Text style={styles.sortInlineLabel}>Sort:</Text>
          {SORT_OPTIONS.map((opt) => (
            <Pressable
              key={opt.value}
              style={[styles.chip, sortBy === opt.value && styles.chipSelected]}
              onPress={() => setSortBy(opt.value)}
            >
              <Text style={[styles.chipText, sortBy === opt.value && styles.chipTextSelected]}>
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {libraryQuery.isLoading && (
        <View style={styles.hintContainer}>
          <ActivityIndicator color={colors.text} />
        </View>
      )}

      {!libraryQuery.isLoading && !hasSearchedOrFiltered && (
        <View style={styles.hintContainer}>
          <Text style={styles.hintText}>
            Search by title, or use Filters to browse by genre, director, or actor.
          </Text>
        </View>
      )}

      {!libraryQuery.isLoading && hasSearchedOrFiltered && results.length === 0 && (
        <View style={styles.hintContainer}>
          <Text style={styles.notOwnedText}>Not in your library</Text>
        </View>
      )}

      {!libraryQuery.isLoading && hasSearchedOrFiltered && results.length > 0 && (
        <FlashList
          data={results}
          numColumns={3}
          keyExtractor={(item) => item.movie.id}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <PosterCard movie={item.movie} />
            </View>
          )}
          contentContainerStyle={styles.listContent}
        />
      )}

      <FilterSheet visible={filterSheetVisible} onClose={() => setFilterSheetVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 12, backgroundColor: colors.background },
  searchRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 10 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
  },
  filterButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  filterButtonText: { fontWeight: '600', color: colors.text },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  sortInlineLabel: { color: colors.textMuted, fontSize: 12, marginRight: 2 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.textMuted, fontSize: 12 },
  chipTextSelected: { color: colors.accentText, fontWeight: '600' },
  hintContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  hintText: { color: colors.textMuted, textAlign: 'center' },
  notOwnedText: { fontSize: 18, fontWeight: '600', color: colors.textMuted },
  listContent: { paddingHorizontal: 12 },
  gridItem: { flex: 1, alignItems: 'center', marginBottom: 12 },
});
