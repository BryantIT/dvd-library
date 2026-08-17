import { StyleSheet, Text, View, Pressable } from 'react-native';
import { insertTestMovie, getAllMovies } from '../db/repositories/libraryRepository';

export default function SettingsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      {__DEV__ && (
        <View style={styles.debugSection}>
          <Text style={styles.debugLabel}>DB debug (Phase 2)</Text>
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
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  title: { fontSize: 24, fontWeight: '600' },
  debugSection: { alignItems: 'center', gap: 12, marginTop: 24 },
  debugLabel: { fontSize: 12, color: '#888' },
  button: { backgroundColor: '#222', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8 },
  buttonText: { color: '#fff', fontSize: 16 },
});
