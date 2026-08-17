import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import {
  getMovieById,
  getMovieCredits,
  getMovieGenreNames,
  updateMovie,
  deleteMovie,
} from '../db/repositories/libraryRepository';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'MovieDetail'>;

const FORMATS = ['DVD', 'Blu-ray', '4K', 'Other'] as const;

export default function MovieDetailScreen({ route, navigation }: Props) {
  const { movieId } = route.params;
  const queryClient = useQueryClient();

  const movieQuery = useQuery({ queryKey: ['movie', movieId], queryFn: () => getMovieById(movieId) });
  const creditsQuery = useQuery({
    queryKey: ['movieCredits', movieId],
    queryFn: () => getMovieCredits(movieId),
  });
  const genresQuery = useQuery({
    queryKey: ['movieGenres', movieId],
    queryFn: () => getMovieGenreNames(movieId),
  });

  const [isEditing, setIsEditing] = useState(false);
  const [format, setFormat] = useState<string>('DVD');
  const [edition, setEdition] = useState('');
  const [condition, setCondition] = useState('');
  const [location, setLocation] = useState('');
  const [isWishlist, setIsWishlist] = useState(false);
  const [saving, setSaving] = useState(false);

  function startEditing() {
    if (!movieQuery.data) return;
    setFormat(movieQuery.data.format ?? 'DVD');
    setEdition(movieQuery.data.edition ?? '');
    setCondition(movieQuery.data.condition ?? '');
    setLocation(movieQuery.data.location ?? '');
    setIsWishlist(movieQuery.data.isWishlist);
    setIsEditing(true);
  }

  async function handleSaveEdit() {
    setSaving(true);
    try {
      await updateMovie(movieId, {
        format,
        edition: edition.trim() || null,
        condition: condition.trim() || null,
        location: location.trim() || null,
        isWishlist,
      });
      await queryClient.invalidateQueries({ queryKey: ['movie', movieId] });
      await queryClient.invalidateQueries({ queryKey: ['movies'] });
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    Alert.alert('Delete this movie?', 'This will remove it from your library. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteMovie(movieId);
          await queryClient.invalidateQueries({ queryKey: ['movies'] });
          navigation.goBack();
        },
      },
    ]);
  }

  if (movieQuery.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }

  if (!movieQuery.data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.noteText}>Movie not found.</Text>
      </View>
    );
  }

  const movie = movieQuery.data;
  const directors = (creditsQuery.data ?? []).filter((c) => c.role === 'director');
  const cast = (creditsQuery.data ?? []).filter((c) => c.role === 'actor');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        {movie.posterUrl ? (
          <Image source={{ uri: movie.posterUrl }} style={styles.poster} />
        ) : (
          <View style={[styles.poster, styles.posterPlaceholder]} />
        )}
        <View style={styles.headerInfo}>
          {movie.isWishlist && (
            <View style={styles.wishlistBadge}>
              <Text style={styles.wishlistBadgeText}>WISHLIST</Text>
            </View>
          )}
          <Text style={styles.title}>{movie.title}</Text>
          <Text style={styles.subtitle}>
            {[
              movie.year,
              movie.runtimeMinutes ? `${movie.runtimeMinutes} min` : null,
              movie.rating != null ? `★ ${movie.rating.toFixed(1)}` : null,
            ]
              .filter(Boolean)
              .join(' • ')}
          </Text>
          {!isEditing && (
            <Text style={styles.subtitle}>
              {[movie.format, movie.edition].filter(Boolean).join(' — ') || 'No format set'}
            </Text>
          )}
        </View>
      </View>

      {!!genresQuery.data?.length && (
        <View style={styles.genreRow}>
          {genresQuery.data.map((name) => (
            <View key={name} style={styles.genreChip}>
              <Text style={styles.genreChipText}>{name}</Text>
            </View>
          ))}
        </View>
      )}

      {!!movie.overview && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Overview</Text>
          <Text style={styles.overview}>{movie.overview}</Text>
        </View>
      )}

      {!!directors.length && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Director</Text>
          <Text style={styles.noteText}>{directors.map((d) => d.name).join(', ')}</Text>
        </View>
      )}

      {!!cast.length && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Cast</Text>
          <Text style={styles.noteText}>{cast.map((c) => c.name).join(', ')}</Text>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Your Notes</Text>

        {isEditing ? (
          <>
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

            <Text style={styles.label}>Edition</Text>
            <TextInput style={styles.input} value={edition} onChangeText={setEdition} />

            <Text style={styles.label}>Condition</Text>
            <TextInput style={styles.input} value={condition} onChangeText={setCondition} />

            <Text style={styles.label}>Location</Text>
            <TextInput style={styles.input} value={location} onChangeText={setLocation} />

            <Text style={styles.label}>Ownership</Text>
            <View style={styles.formatRow}>
              <Pressable
                style={[styles.formatChip, !isWishlist && styles.formatChipSelected]}
                onPress={() => setIsWishlist(false)}
              >
                <Text style={[styles.formatChipText, !isWishlist && styles.formatChipTextSelected]}>
                  Owned
                </Text>
              </Pressable>
              <Pressable
                style={[styles.formatChip, isWishlist && styles.formatChipSelected]}
                onPress={() => setIsWishlist(true)}
              >
                <Text style={[styles.formatChipText, isWishlist && styles.formatChipTextSelected]}>
                  Wishlist
                </Text>
              </Pressable>
            </View>

            <View style={styles.editActionsRow}>
              <Pressable style={styles.secondaryButton} onPress={() => setIsEditing(false)}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.primaryButton, saving && styles.buttonDisabled]}
                onPress={handleSaveEdit}
                disabled={saving}
              >
                <Text style={styles.primaryButtonText}>{saving ? 'Saving…' : 'Save'}</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.noteText}>Condition: {movie.condition || '—'}</Text>
            <Text style={styles.noteText}>Location: {movie.location || '—'}</Text>
            <Pressable style={styles.secondaryButton} onPress={startEditing}>
              <Text style={styles.secondaryButtonText}>Edit</Text>
            </Pressable>
          </>
        )}
      </View>

      {!isEditing && (
        <Pressable style={styles.deleteButton} onPress={handleDelete}>
          <Text style={styles.deleteButtonText}>Delete from Library</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  headerRow: { flexDirection: 'row', gap: 12 },
  poster: { width: 120, height: 180, borderRadius: 8, backgroundColor: colors.surfaceAlt },
  posterPlaceholder: {},
  headerInfo: { flex: 1, justifyContent: 'center' },
  wishlistBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 4,
  },
  wishlistBadgeText: { color: colors.accentText, fontSize: 10, fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  subtitle: { color: colors.textMuted, marginTop: 4 },
  genreRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  genreChip: { backgroundColor: colors.surfaceAlt, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
  genreChipText: { fontSize: 12, color: colors.text },
  section: { marginTop: 16 },
  sectionLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 4, textTransform: 'uppercase' },
  overview: { color: colors.text, lineHeight: 20 },
  noteText: { color: colors.text },
  label: { fontSize: 13, color: colors.textMuted, marginTop: 8, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
  },
  formatRow: { flexDirection: 'row', gap: 8 },
  formatChip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  formatChipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  formatChipText: { color: colors.text },
  formatChipTextSelected: { color: colors.accentText },
  editActionsRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  primaryButton: { flex: 1, backgroundColor: colors.accent, borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  primaryButtonText: { color: colors.accentText, fontWeight: '600' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 10,
    flex: 1,
  },
  secondaryButtonText: { color: colors.text, fontWeight: '600' },
  buttonDisabled: { opacity: 0.5 },
  deleteButton: { marginTop: 28, alignItems: 'center', paddingVertical: 12 },
  deleteButtonText: { color: colors.danger, fontWeight: '600' },
});
