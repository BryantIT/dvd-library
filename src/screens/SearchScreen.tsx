import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View, Pressable } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSearchableLibrary } from '../db/repositories/libraryRepository';
import { filterAndSearchLibrary } from '../utils/librarySearch';
import { useLibraryFilterStore } from '../stores/useLibraryFilterStore';
import PosterCard from '../components/PosterCard';
import FilterSheet from '../components/FilterSheet';

export default function SearchScreen() {
  const queryClient = useQueryClient();
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);

  const libraryQuery = useQuery({ queryKey: ['searchableLibrary'], queryFn: getSearchableLibrary });
  const { query, genreIds, actorIds, directorIds, setQuery } = useLibraryFilterStore();

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['searchableLibrary'] });
    }, [queryClient])
  );

  const results = useMemo(
    () =>
      filterAndSearchLibrary(libraryQuery.data ?? [], { query, genreIds, actorIds, directorIds }),
    [libraryQuery.data, query, genreIds, actorIds, directorIds]
  );

  const activeFilterCount = genreIds.length + actorIds.length + directorIds.length;
  const hasSearchedOrFiltered = query.trim().length > 0 || activeFilterCount > 0;

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Search your library…"
          value={query}
          onChangeText={setQuery}
        />
        <Pressable style={styles.filterButton} onPress={() => setFilterSheetVisible(true)}>
          <Text style={styles.filterButtonText}>
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </Pressable>
      </View>

      {!hasSearchedOrFiltered && (
        <View style={styles.hintContainer}>
          <Text style={styles.hintText}>Search by title, or use Filters to browse by genre, director, or actor.</Text>
        </View>
      )}

      {hasSearchedOrFiltered && results.length === 0 && (
        <View style={styles.hintContainer}>
          <Text style={styles.notOwnedText}>Not in your library</Text>
        </View>
      )}

      {hasSearchedOrFiltered && results.length > 0 && (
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
  container: { flex: 1, paddingTop: 12 },
  searchRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  filterButton: {
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 8,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  filterButtonText: { fontWeight: '600' },
  hintContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  hintText: { color: '#666', textAlign: 'center' },
  notOwnedText: { fontSize: 18, fontWeight: '600', color: '#666' },
  listContent: { paddingHorizontal: 12 },
  gridItem: { flex: 1, alignItems: 'center', marginBottom: 12 },
});
