import { useCallback, useState } from 'react';
import { StyleSheet, Text, View, Pressable, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { lookupBarcode } from '../services/barcodeLookupService';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

type ScanState =
  | { status: 'scanning' }
  | { status: 'looking-up'; upc: string }
  | { status: 'error'; upc: string; message: string };

export default function ScanScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanState, setScanState] = useState<ScanState>({ status: 'scanning' });

  // Batch mode (US-3.6): whenever this screen regains focus — e.g. after
  // saving/backing out of AddManual — the camera is ready for the next scan.
  useFocusEffect(
    useCallback(() => {
      setScanState({ status: 'scanning' });
    }, [])
  );

  async function handleBarcodeScanned(scan: BarcodeScanningResult) {
    if (scanState.status !== 'scanning') return; // ignore while a lookup is in progress/showing result

    const upc = scan.data;
    setScanState({ status: 'looking-up', upc });
    console.log('[Scan] raw barcode value:', upc, 'type:', scan.type);

    try {
      const result = await lookupBarcode(upc);
      console.log('[Scan] lookup result for', upc, ':', result);
      if (result) {
        // Feed the guessed title into the same TMDB search + confirm flow as manual add.
        navigation.navigate('AddManual', { initialQuery: result.title });
      } else {
        navigation.navigate('AddManual', {
          notice: `Barcode ${upc} not found — search for it manually.`,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.log('[Scan] lookup error for', upc, ':', message);
      setScanState({ status: 'error', upc, message });
    }
  }

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionText}>Camera access is needed to scan barcodes.</Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Camera Permission</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['upc_a', 'upc_e', 'ean13', 'ean8'] }}
        onBarcodeScanned={handleBarcodeScanned}
      />

      <View style={styles.overlay}>
        {scanState.status === 'scanning' && <Text style={styles.overlayHint}>Point at a barcode</Text>}

        {scanState.status === 'looking-up' && (
          <View style={styles.resultCard}>
            <Text style={styles.upcText}>UPC: {scanState.upc}</Text>
            <ActivityIndicator color={colors.text} style={{ marginTop: 8 }} />
          </View>
        )}

        {scanState.status === 'error' && (
          <View style={styles.resultCard}>
            <Text style={styles.upcText}>UPC: {scanState.upc}</Text>
            <Text style={styles.errorText}>Lookup failed: {scanState.message}</Text>
            <Pressable style={styles.button} onPress={() => setScanState({ status: 'scanning' })}>
              <Text style={styles.buttonText}>Scan Next</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.secondaryButton]}
              onPress={() =>
                navigation.navigate('AddManual', {
                  notice: `Couldn't look up UPC ${scanState.upc} — search for it manually.`,
                })
              }
            >
              <Text style={styles.buttonText}>Add Manually</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
    backgroundColor: colors.background,
  },
  permissionText: { textAlign: 'center', color: colors.text },
  button: { backgroundColor: colors.accent, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, marginTop: 12 },
  secondaryButton: { backgroundColor: colors.surfaceAlt },
  buttonText: { color: colors.accentText, fontSize: 16, textAlign: 'center' },
  overlay: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20 },
  overlayHint: {
    color: colors.text,
    textAlign: 'center',
    backgroundColor: colors.overlay,
    padding: 10,
    borderRadius: 8,
  },
  resultCard: { backgroundColor: colors.surface, borderRadius: 12, padding: 16 },
  upcText: { color: colors.textMuted, fontSize: 13 },
  errorText: { color: colors.danger, marginTop: 4 },
});
