import { useState } from 'react';
import {
  Alert,
  View,
  TextInput,
  FlatList,
  Text,
  Pressable,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { searchMovies, getMovieDetails } from '../services/movieMetadataService';
import { findMoviesByTitle, insertMovie, DuplicateMovie } from '../db/repositories/libraryRepository';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type { RootStackParamList } from '../navigation/types';

const FORMATS = ['DVD', 'Blu-ray', '4K', 'Other'] as const;

type Selected = { tmdbId: number | null; title: string };

type Props = NativeStackScreenProps<RootStackParamList, 'AddManual'>;

export default function AddManualScreen({ route, navigation }: Props) {
  const [query, setQuery] = useState(route.params?.initialQuery ?? '');
  const debouncedQuery = useDebouncedValue(query, 300);
  const [selected, setSelected] = useState<Selected | null>(null);

  const [format, setFormat] = useState<string>('DVD');
  const [edition, setEdition] = useState('');
  const [condition, setCondition] = useState('');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);

  const searchQuery = useQuery({
    queryKey: ['tmdbSearch', debouncedQuery],
    queryFn: () => searchMovies(debouncedQuery),
    enabled: debouncedQuery.trim().length > 1,
  });

  const detailsQuery = useQuery({
    queryKey: ['tmdbDetails', selected?.tmdbId],
    queryFn: () => getMovieDetails(selected!.tmdbId as number),
    enabled: selected?.tmdbId != null,
  });

  async function performSave() {
    const details = detailsQuery.data;
    await insertMovie({
      title: details?.title ?? selected?.title ?? query,
      year: details?.year ?? null,
      overview: details?.overview ?? null,
      posterUrl: details?.posterUrl ?? null,
      runtimeMinutes: details?.runtimeMinutes ?? null,
      format,
      edition: edition.trim() || null,
      condition: condition.trim() || null,
      location: location.trim() || null,
      tmdbId: selected?.tmdbId ?? null,
      genres: details?.genres,
      credits: details?.credits,
    });
    navigation.goBack();
  }

  function promptDuplicate(existing: DuplicateMovie) {
    Alert.alert(
      'You already own this',
      `"${existing.title}"${existing.format ? ` (${existing.format})` : ''} is already in your library.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'View Existing',
          onPress: () => navigation.navigate('MovieDetail', { movieId: existing.id }),
        },
        { text: 'Add Anyway', onPress: () => performSave() },
      ]
    );
  }

  async function handleSave() {
    const title = detailsQuery.data?.title ?? selected?.title ?? query;
    setSaving(true);
    try {
      const duplicates = await findMoviesByTitle(title);
      if (duplicates.length > 0) {
        promptDuplicate(duplicates[0]);
        return;
      }
      await performSave();
    } finally {
      setSaving(false);
    }
  }

  if (selected) {
    const isBlank = selected.tmdbId == null;
    return (
      <View style={styles.container}>
        <Pressable onPress={() => setSelected(null)}>
          <Text style={styles.link}>‹ Back to search</Text>
        </Pressable>

        <Text style={styles.formTitle}>{selected.title || '(untitled)'}</Text>

        {!isBlank && detailsQuery.isLoading && <ActivityIndicator style={{ marginVertical: 8 }} />}
        {!isBlank && detailsQuery.isError && (
          <Text style={styles.error}>
            Couldn't load details: {(detailsQuery.error as Error).message}
          </Text>
        )}
        {!isBlank && detailsQuery.data && (
          <Text style={styles.overview} numberOfLines={4}>
            {detailsQuery.data.overview || 'No synopsis available.'}
          </Text>
        )}

        <Text style={styles.label}>Format</Text>
        <View style={styles.formatRow}>
          {FORMATS.map((f) => (
            <Pressable
              key={f}
              style={[styles.formatChip, format === f && styles.formatChipSelected]}
              onPress={() => setFormat(f)}
            >
              <Text style={[styles.formatChipText, format === f && styles.formatChipTextSelected]}>
                {f}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Edition (optional)</Text>
        <TextInput
          style={styles.input}
          value={edition}
          onChangeText={setEdition}
          placeholder="e.g. Director's Cut"
        />

        <Text style={styles.label}>Condition (optional)</Text>
        <TextInput
          style={styles.input}
          value={condition}
          onChangeText={setCondition}
          placeholder="e.g. Like new"
        />

        <Text style={styles.label}>Location (optional)</Text>
        <TextInput
          style={styles.input}
          value={location}
          onChangeText={setLocation}
          placeholder="e.g. Shelf 2"
        />

        <Pressable
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>{saving ? 'Saving…' : 'Save to Library'}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!!route.params?.notice && <Text style={styles.notice}>{route.params.notice}</Text>}

      <TextInput
        style={styles.input}
        placeholder="Search a movie title…"
        value={query}
        onChangeText={setQuery}
        autoFocus
      />

      <Pressable
        style={styles.manualLink}
        onPress={() => setSelected({ tmdbId: null, title: query.trim() })}
      >
        <Text style={styles.link}>Can't find it? Add manually instead</Text>
      </Pressable>

      {searchQuery.isFetching && <ActivityIndicator style={{ marginTop: 12 }} />}

      {searchQuery.isError && (
        <Text style={styles.error}>{(searchQuery.error as Error).message}</Text>
      )}

      <FlatList
        data={searchQuery.data ?? []}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <Pressable
            style={styles.resultRow}
            onPress={() => setSelected({ tmdbId: item.id, title: item.title })}
          >
            {item.posterUrl ? (
              <Image source={{ uri: item.posterUrl }} style={styles.poster} />
            ) : (
              <View style={[styles.poster, styles.posterPlaceholder]} />
            )}
            <View style={styles.resultInfo}>
              <Text style={styles.resultTitle}>{item.title}</Text>
              <Text style={styles.resultYear}>{item.releaseDate?.slice(0, 4) ?? 'Unknown year'}</Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          debouncedQuery.trim().length > 1 && !searchQuery.isFetching ? (
            <Text style={styles.noResults}>No matches found for "{debouncedQuery}"</Text>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 8,
  },
  link: { color: '#2563eb', fontSize: 14 },
  notice: {
    color: '#92400e',
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    fontSize: 13,
  },
  manualLink: { marginBottom: 12 },
  error: { color: '#c00', marginTop: 8 },
  noResults: { textAlign: 'center', marginTop: 24, color: '#666' },
  resultRow: { flexDirection: 'row', gap: 12, paddingVertical: 8 },
  poster: { width: 60, height: 90, borderRadius: 6, backgroundColor: '#eee' },
  posterPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  resultInfo: { flex: 1, justifyContent: 'center' },
  resultTitle: { fontSize: 16, fontWeight: '600' },
  resultYear: { fontSize: 13, color: '#666', marginTop: 2 },
  formTitle: { fontSize: 20, fontWeight: '700', marginVertical: 8 },
  overview: { color: '#444', marginBottom: 12 },
  label: { fontSize: 13, color: '#666', marginTop: 8, marginBottom: 4 },
  formatRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  formatChip: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  formatChipSelected: { backgroundColor: '#222', borderColor: '#222' },
  formatChipText: { color: '#222' },
  formatChipTextSelected: { color: '#fff' },
  saveButton: {
    backgroundColor: '#222',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  saveButtonDisabled: { opacity: 0.5 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
