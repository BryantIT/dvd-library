import { useState } from 'react';
import { Alert, StyleSheet, Text, View, Pressable, ActivityIndicator } from 'react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { insertTestMovie, getAllMovies } from '../db/repositories/libraryRepository';
import { exportLibrary, importLibrary } from '../services/exportImportService';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

export default function SettingsScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  async function handleExport() {
    setBusy('export');
    try {
      await exportLibrary();
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleImport() {
    setBusy('import');
    try {
      const result = await importLibrary();
      if (result) {
        await queryClient.invalidateQueries({ queryKey: ['movies'] });
        Alert.alert('Import complete', `Restored ${result.moviesImported} movie(s).`);
      }
    } catch (err) {
      Alert.alert('Import failed', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Library</Text>
        <Pressable style={styles.button} onPress={() => navigation.navigate('Stats')}>
          <Text style={styles.buttonText}>Library Stats</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Library Backup</Text>
        <Pressable style={styles.button} onPress={handleExport} disabled={busy !== null}>
          {busy === 'export' ? (
            <ActivityIndicator color={colors.accentText} />
          ) : (
            <Text style={styles.buttonText}>Export Library</Text>
          )}
        </Pressable>
        <Pressable style={styles.button} onPress={handleImport} disabled={busy !== null}>
          {busy === 'import' ? (
            <ActivityIndicator color={colors.accentText} />
          ) : (
            <Text style={styles.buttonText}>Import Library</Text>
          )}
        </Pressable>
      </View>

      {__DEV__ && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>DB debug (Phase 2)</Text>
          <Pressable
            style={styles.button}
            onPress={async () => {
              const movie = await insertTestMovie();
              console.log('Inserted test movie:', movie);
            }}
          >
            <Text style={styles.buttonText}>Insert test movie</Text>
          </Pressable>
          <Pressable
            style={styles.button}
            onPress={async () => {
              const all = await getAllMovies();
              console.log('All movies:', all);
            }}
          >
            <Text style={styles.buttonText}>Log all movies</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: colors.background },
  title: { fontSize: 24, fontWeight: '600', color: colors.text },
  section: { alignItems: 'center', gap: 12, marginTop: 24 },
  sectionLabel: { fontSize: 12, color: colors.textMuted },
  button: {
    backgroundColor: colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    minWidth: 180,
    alignItems: 'center',
  },
  buttonText: { color: colors.accentText, fontSize: 16, fontWeight: '600' },
});
