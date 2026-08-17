import { StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import PosterCard from './PosterCard';
import type { Movie } from '../types/movie';
import { colors } from '../theme/colors';

export default function CarouselRow({ title, movies }: { title: string; movies: Movie[] }) {
  if (movies.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <FlashList
        data={movies}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <PosterCard movie={item} />}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 20 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 8, paddingHorizontal: 16, color: colors.text },
  listContent: { paddingHorizontal: 16 },
});
