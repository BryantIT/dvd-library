import { useState } from 'react';
import { StyleSheet, Text, View, Pressable, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { lookupBarcode, BarcodeLookupResult } from '../services/barcodeLookupService';

type ScanState =
  | { status: 'scanning' }
  | { status: 'looking-up'; upc: string }
  | { status: 'found'; upc: string; result: NonNullable<BarcodeLookupResult> }
  | { status: 'not-found'; upc: string }
  | { status: 'error'; upc: string; message: string };

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanState, setScanState] = useState<ScanState>({ status: 'scanning' });

  async function handleBarcodeScanned(scan: BarcodeScanningResult) {
    if (scanState.status !== 'scanning') return; // ignore while a lookup is in progress/showing result

    const upc = scan.data;
    setScanState({ status: 'looking-up', upc });
    console.log('[Scan] raw barcode value:', upc, 'type:', scan.type);

    try {
      const result = await lookupBarcode(upc);
      console.log('[Scan] lookup result for', upc, ':', result);
      setScanState(result ? { status: 'found', upc, result } : { status: 'not-found', upc });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.log('[Scan] lookup error for', upc, ':', message);
      setScanState({ status: 'error', upc, message });
    }
  }

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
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
            <ActivityIndicator style={{ marginTop: 8 }} />
          </View>
        )}

        {scanState.status === 'found' && (
          <View style={styles.resultCard}>
            <Text style={styles.upcText}>UPC: {scanState.upc}</Text>
            <Text style={styles.resultTitle}>{scanState.result.title}</Text>
            {!!scanState.result.brand && <Text style={styles.resultSubtitle}>{scanState.result.brand}</Text>}
            <Pressable style={styles.button} onPress={() => setScanState({ status: 'scanning' })}>
              <Text style={styles.buttonText}>Scan Next</Text>
            </Pressable>
          </View>
        )}

        {scanState.status === 'not-found' && (
          <View style={styles.resultCard}>
            <Text style={styles.upcText}>UPC: {scanState.upc}</Text>
            <Text style={styles.resultTitle}>No match found</Text>
            <Pressable style={styles.button} onPress={() => setScanState({ status: 'scanning' })}>
              <Text style={styles.buttonText}>Scan Next</Text>
            </Pressable>
          </View>
        )}

        {scanState.status === 'error' && (
          <View style={styles.resultCard}>
            <Text style={styles.upcText}>UPC: {scanState.upc}</Text>
            <Text style={styles.errorText}>Lookup failed: {scanState.message}</Text>
            <Pressable style={styles.button} onPress={() => setScanState({ status: 'scanning' })}>
              <Text style={styles.buttonText}>Scan Next</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  permissionText: { textAlign: 'center' },
  button: { backgroundColor: '#222', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, marginTop: 12 },
  buttonText: { color: '#fff', fontSize: 16, textAlign: 'center' },
  overlay: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20 },
  overlayHint: {
    color: '#fff',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10,
    borderRadius: 8,
  },
  resultCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  upcText: { color: '#666', fontSize: 13 },
  resultTitle: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  resultSubtitle: { color: '#666', marginTop: 2 },
  errorText: { color: '#c00', marginTop: 4 },
});
