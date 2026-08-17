import { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getRecentMovies,
  getAllMoviesSortedByTitle,
  getMoviesByGenre,
} from '../db/repositories/libraryRepository';
import CarouselRow from '../components/CarouselRow';
import type { RootStackParamList } from '../navigation/types';

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const recentQuery = useQuery({ queryKey: ['movies', 'recent'], queryFn: () => getRecentMovies() });
  const allQuery = useQuery({ queryKey: ['movies', 'all'], queryFn: getAllMoviesSortedByTitle });
  const byGenreQuery = useQuery({ queryKey: ['movies', 'byGenre'], queryFn: getMoviesByGenre });

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['movies'] });
    }, [queryClient])
  );

  const isEmpty = (allQuery.data?.length ?? 0) === 0;

  return (
    <View style={styles.container}>
      {isEmpty ? (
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
          <CarouselRow title="All Movies" movies={allQuery.data ?? []} />
        </ScrollView>
      )}

      {!isEmpty && (
        <Pressable style={styles.fab} onPress={() => navigation.navigate('AddManual')}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingVertical: 16 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  emptyTitle: { fontSize: 20, fontWeight: '700' },
  emptySubtitle: { color: '#666', textAlign: 'center' },
  button: { backgroundColor: '#222', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 30 },
});
