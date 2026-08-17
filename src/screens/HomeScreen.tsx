import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getRecentMovies,
  getOwnedMovies,
  getMoviesByGenre,
  getWishlistMovies,
} from '../db/repositories/libraryRepository';
import CarouselRow from '../components/CarouselRow';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { SORT_OPTIONS, sortMovies, type SortOption } from '../utils/sortMovies';

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const [sortBy, setSortBy] = useState<SortOption>('title');

  const recentQuery = useQuery({ queryKey: ['movies', 'recent'], queryFn: () => getRecentMovies() });
  const allQuery = useQuery({ queryKey: ['movies', 'all'], queryFn: getOwnedMovies });
  const byGenreQuery = useQuery({ queryKey: ['movies', 'byGenre'], queryFn: getMoviesByGenre });
  const wishlistQuery = useQuery({ queryKey: ['movies', 'wishlist'], queryFn: getWishlistMovies });

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['movies'] });
    }, [queryClient])
  );

  const isLoading = allQuery.isLoading || wishlistQuery.isLoading;
  const isEmpty =
    !isLoading && (allQuery.data?.length ?? 0) === 0 && (wishlistQuery.data?.length ?? 0) === 0;
  const sortedAll = allQuery.data ? sortMovies(allQuery.data, sortBy, (m) => m) : [];

  return (
    <View style={styles.container}>
      {isLoading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator color={colors.text} />
        </View>
      ) : isEmpty ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>Your library is empty</Text>
          <Text style={styles.emptySubtitle}>Add your first DVD to get started.</Text>
          <Pressable style={styles.button} onPress={() => navigation.navigate('AddManual')}>
            <Text style={styles.buttonText}>Add Manually</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <CarouselRow title="Recently Added" movies={recentQuery.data ?? []} />
          {byGenreQuery.data?.map((row) => (
            <CarouselRow key={row.genre.id} title={row.genre.name} movies={row.movies} />
          ))}
          <CarouselRow title="Wishlist" movies={wishlistQuery.data ?? []} />

          {sortedAll.length > 0 && (
            <>
              <View style={styles.sortRow}>
                <Text style={styles.sortLabel}>Sort All Movies by</Text>
                <View style={styles.sortChips}>
                  {SORT_OPTIONS.map((opt) => (
                    <Pressable
                      key={opt.value}
                      style={[styles.sortChip, sortBy === opt.value && styles.sortChipSelected]}
                      onPress={() => setSortBy(opt.value)}
                    >
                      <Text style={[styles.sortChipText, sortBy === opt.value && styles.sortChipTextSelected]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <CarouselRow title="All Movies" movies={sortedAll} />
            </>
          )}
        </ScrollView>
      )}

      {!isEmpty && !isLoading && (
        <Pressable style={styles.fab} onPress={() => navigation.navigate('AddManual')}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingVertical: 16 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  emptySubtitle: { color: colors.textMuted, textAlign: 'center' },
  button: { backgroundColor: colors.accent, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, marginTop: 8 },
  buttonText: { color: colors.accentText, fontSize: 16, fontWeight: '600' },
  sortRow: { paddingHorizontal: 16, marginBottom: 8, marginTop: -6 },
  sortLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 6, textTransform: 'uppercase' },
  sortChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sortChip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  sortChipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  sortChipText: { color: colors.textMuted, fontSize: 12 },
  sortChipTextSelected: { color: colors.accentText, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  fabText: { color: colors.accentText, fontSize: 28, lineHeight: 30 },
});
