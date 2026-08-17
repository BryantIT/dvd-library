import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getLibraryStats } from '../db/repositories/libraryRepository';
import { colors } from '../theme/colors';

function StatRow({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <View style={styles.statRow}>
      <View style={styles.statRowHeader}>
        <Text style={styles.statRowLabel}>{label}</Text>
        <Text style={styles.statRowCount}>{count}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

export default function StatsScreen() {
  const statsQuery = useQuery({ queryKey: ['libraryStats'], queryFn: getLibraryStats });

  if (statsQuery.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }

  const stats = statsQuery.data;

  if (!stats || (stats.totalOwned === 0 && stats.totalWishlist === 0)) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Add some movies to see your library stats.</Text>
      </View>
    );
  }

  const maxGenreCount = Math.max(1, ...stats.byGenre.map((g) => g.count));
  const maxFormatCount = Math.max(1, ...stats.byFormat.map((f) => f.count));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.totalsRow}>
        <View style={styles.totalCard}>
          <Text style={styles.totalNumber}>{stats.totalOwned}</Text>
          <Text style={styles.totalLabel}>In Collection</Text>
        </View>
        <View style={styles.totalCard}>
          <Text style={styles.totalNumber}>{stats.totalWishlist}</Text>
          <Text style={styles.totalLabel}>On Wishlist</Text>
        </View>
      </View>

      {stats.byFormat.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>By Format</Text>
          {stats.byFormat.map((row) => (
            <StatRow key={row.format} label={row.format} count={row.count} total={maxFormatCount} />
          ))}
        </View>
      )}

      {stats.byGenre.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>By Genre</Text>
          {stats.byGenre.map((row) => (
            <StatRow key={row.name} label={row.name} count={row.count} total={maxGenreCount} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.background,
  },
  emptyText: { color: colors.textMuted, textAlign: 'center' },
  totalsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  totalCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 20,
    alignItems: 'center',
  },
  totalNumber: { fontSize: 32, fontWeight: '800', color: colors.accent },
  totalLabel: { color: colors.textMuted, marginTop: 4, fontSize: 13 },
  section: { marginBottom: 24 },
  sectionLabel: {
    fontSize: 13,
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  statRow: { marginBottom: 12 },
  statRowHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  statRowLabel: { color: colors.text, fontSize: 14 },
  statRowCount: { color: colors.textMuted, fontSize: 14 },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 3 },
});
