import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import type { Movie } from '../types/movie';

export const POSTER_CARD_WIDTH = 110;

export default function PosterCard({ movie }: { movie: Movie }) {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  return (
    <Pressable
      style={styles.container}
      onPress={() => navigation.navigate('MovieDetail', { movieId: movie.id })}
    >
      {movie.posterUrl ? (
        <Image source={{ uri: movie.posterUrl }} style={styles.poster} />
      ) : (
        <View style={[styles.poster, styles.posterPlaceholder]}>
          <Text style={styles.posterPlaceholderText} numberOfLines={3}>
            {movie.title}
          </Text>
        </View>
      )}
      <Text style={styles.title} numberOfLines={1}>
        {movie.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { width: POSTER_CARD_WIDTH, marginRight: 10 },
  poster: {
    width: POSTER_CARD_WIDTH,
    height: POSTER_CARD_WIDTH * 1.5,
    borderRadius: 8,
    backgroundColor: '#eee',
  },
  posterPlaceholder: { alignItems: 'center', justifyContent: 'center', padding: 6 },
  posterPlaceholderText: { fontSize: 12, textAlign: 'center', color: '#555' },
  title: { fontSize: 13, marginTop: 4 },
});
