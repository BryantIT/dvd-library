import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import type { Movie } from '../types/movie';
import { colors } from '../theme/colors';

export const POSTER_CARD_WIDTH = 110;

export default function PosterCard({ movie }: { movie: Movie }) {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  return (
    <Pressable
      style={styles.container}
      onPress={() => navigation.navigate('MovieDetail', { movieId: movie.id })}
    >
      <View>
        {movie.posterUrl ? (
          <Image source={{ uri: movie.posterUrl }} style={styles.poster} />
        ) : (
          <View style={[styles.poster, styles.posterPlaceholder]}>
            <Text style={styles.posterPlaceholderText} numberOfLines={3}>
              {movie.title}
            </Text>
          </View>
        )}
        {movie.isWishlist && (
          <View style={styles.wishlistBadge}>
            <Text style={styles.wishlistBadgeText}>WISHLIST</Text>
          </View>
        )}
      </View>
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
    backgroundColor: colors.surfaceAlt,
  },
  posterPlaceholder: { alignItems: 'center', justifyContent: 'center', padding: 6 },
  posterPlaceholderText: { fontSize: 12, textAlign: 'center', color: colors.textMuted },
  wishlistBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: colors.accent,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  wishlistBadgeText: { color: colors.accentText, fontSize: 9, fontWeight: '700' },
  title: { fontSize: 13, marginTop: 4, color: colors.text },
});
