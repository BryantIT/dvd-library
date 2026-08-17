import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getFilterOptions } from '../db/repositories/libraryRepository';
import { useLibraryFilterStore } from '../stores/useLibraryFilterStore';

function ChipGroup<T extends string | number>({
  options,
  selected,
  onToggle,
}: {
  options: { id: T; label: string }[];
  selected: T[];
  onToggle: (id: T) => void;
}) {
  if (options.length === 0) {
    return <Text style={styles.emptyGroupText}>None in your library yet.</Text>;
  }
  return (
    <View style={styles.chipRow}>
      {options.map((opt) => {
        const isSelected = selected.includes(opt.id);
        return (
          <Pressable
            key={String(opt.id)}
            style={[styles.chip, isSelected && styles.chipSelected]}
            onPress={() => onToggle(opt.id)}
          >
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function FilterSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const optionsQuery = useQuery({ queryKey: ['filterOptions'], queryFn: getFilterOptions, enabled: visible });
  const { genreIds, actorIds, directorIds, toggleGenre, toggleActor, toggleDirector, clearFilters } =
    useLibraryFilterStore();

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Filters</Text>
            <Pressable onPress={onClose}>
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          </View>

          <ScrollView>
            <Text style={styles.sectionLabel}>Genres</Text>
            <ChipGroup
              options={(optionsQuery.data?.genres ?? []).map((g) => ({ id: g.id, label: g.name }))}
              selected={genreIds}
              onToggle={toggleGenre}
            />

            <Text style={styles.sectionLabel}>Directors</Text>
            <ChipGroup
              options={(optionsQuery.data?.directors ?? []).map((d) => ({ id: d.id, label: d.name }))}
              selected={directorIds}
              onToggle={toggleDirector}
            />

            <Text style={styles.sectionLabel}>Actors</Text>
            <ChipGroup
              options={(optionsQuery.data?.actors ?? []).map((a) => ({ id: a.id, label: a.name }))}
              selected={actorIds}
              onToggle={toggleActor}
            />
          </ScrollView>

          <Pressable style={styles.clearButton} onPress={clearFilters}>
            <Text style={styles.clearButtonText}>Clear all filters</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, maxHeight: '75%' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  doneText: { color: '#2563eb', fontSize: 16, fontWeight: '600' },
  sectionLabel: { fontSize: 13, color: '#888', textTransform: 'uppercase', marginTop: 16, marginBottom: 8 },
  emptyGroupText: { color: '#999', fontStyle: 'italic' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: '#ccc', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  chipSelected: { backgroundColor: '#222', borderColor: '#222' },
  chipText: { color: '#222' },
  chipTextSelected: { color: '#fff' },
  clearButton: { alignItems: 'center', paddingVertical: 12, marginTop: 8 },
  clearButtonText: { color: '#c00', fontWeight: '600' },
});
