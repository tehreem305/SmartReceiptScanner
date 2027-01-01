import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNav from '@/components/BottomNav';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Palette, Radii, Space } from '@/constants/design';
import {
  getOcrAvailability,
  prepareReceiptImage,
  runReceiptOcr,
  validateReceiptImageDimensions,
} from '@/services/ocrService';
import { setScanSession } from '@/services/scanSession';

interface SelectedImage {
  uri: string;
  width: number;
  height: number;
  qualityWarnings: string[];
  qualityOk: boolean;
}

export default function ScannerScreen() {
  const router = useRouter();
  const ocrAvailability = useMemo(() => getOcrAvailability(), []);

  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(null);
  const [processing, setProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const acceptPickedAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    setErrorMsg(null);
    const quality = validateReceiptImageDimensions(asset.width, asset.height);
    if (!quality.ok) {
      setErrorMsg(quality.warnings[0]);
    }
    setSelectedImage({
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
      qualityWarnings: quality.warnings,
      qualityOk: quality.ok,
    });
  };

  const handleOpenSettings = () => {
    void Linking.openSettings().catch(() => {
      Alert.alert('Settings Unavailable', 'Please enable camera or photo permissions in device Settings.');
    });
  };

  const handleTakePhoto = async () => {
    if (processing) return;
    setErrorMsg(null);

    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Camera Permission Needed',
          'Allow camera access to capture receipt photos.',
          perm.canAskAgain
            ? [{ text: 'OK' }]
            : [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Open Settings', onPress: handleOpenSettings },
              ]
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.9,
        exif: true,
      });

      if (!result.canceled && result.assets[0]) {
        await acceptPickedAsset(result.assets[0]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to open camera on this device.';
      setErrorMsg(msg);
      Alert.alert('Camera Error', msg);
    }
  };

  const handlePickFromGallery = async () => {
    if (processing) return;
    setErrorMsg(null);

    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Photo Library Permission Needed',
          'Allow photo library access to choose a receipt image.',
          perm.canAskAgain
            ? [{ text: 'OK' }]
            : [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Open Settings', onPress: handleOpenSettings },
              ]
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.95,
      });

      if (!result.canceled && result.assets[0]) {
        await acceptPickedAsset(result.assets[0]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to open gallery.';
      setErrorMsg(msg);
      Alert.alert('Gallery Error', msg);
    }
  };

  const handleRotate = async () => {
    if (!selectedImage || processing) return;
    setProcessing(true);
    setProcessingLabel('Rotating image...');
    setErrorMsg(null);
    try {
      const rotated = await prepareReceiptImage(selectedImage.uri, {
        rotateDegrees: 90,
        width: selectedImage.width,
      });
      const quality = validateReceiptImageDimensions(rotated.width, rotated.height);
      setSelectedImage({
        uri: rotated.uri,
        width: rotated.width,
        height: rotated.height,
        qualityWarnings: quality.warnings,
        qualityOk: quality.ok,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not rotate image.');
    } finally {
      setProcessing(false);
      setProcessingLabel('');
    }
  };

  const handleScanReceipt = async () => {
    if (!selectedImage || processing) return;
    setErrorMsg(null);
    setProcessing(true);

    try {
      setProcessingLabel('Optimizing receipt image...');
      let workingUri = selectedImage.uri;
      try {
        const prepared = await prepareReceiptImage(selectedImage.uri, {
          maxWidth: 2000,
          width: selectedImage.width,
        });
        workingUri = prepared.uri;
      } catch {
        // If preprocessing/compression fails on an Android gallery/content URI, fall back to original image
        workingUri = selectedImage.uri;
      }

      if (!ocrAvailability.available) {
        setProcessing(false);
        setProcessingLabel('');
        Alert.alert(
          'Development Build Required for OCR',
          ocrAvailability.reason ||
            'On-device OCR requires a custom Expo development build. You can still attach this receipt image and enter its details manually now.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Attach & Review Manually',
              onPress: () => {
                setScanSession({
                  imageUri: workingUri,
                  ocrResult: null,
                  createdAt: Date.now(),
                });
                router.push('/review');
              },
            },
          ]
        );
        return;
      }

      setProcessingLabel(`Extracting text with ${ocrAvailability.engine}...`);
      const ocrResult = await runReceiptOcr(workingUri);

      setScanSession({
        imageUri: workingUri,
        ocrResult,
        createdAt: Date.now(),
      });
      router.push('/review');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Receipt text extraction failed.';
      setErrorMsg(msg);
      Alert.alert(
        'OCR Failed',
        `${msg}\n\nYou can retake the photo or attach it and enter the details manually.`,
        [
          { text: 'Retry Later', style: 'cancel' },
          {
            text: 'Attach & Enter Manually',
            onPress: () => {
              setScanSession({
                imageUri: selectedImage.uri,
                ocrResult: null,
                createdAt: Date.now(),
              });
              router.push('/review');
            },
          },
        ]
      );
    } finally {
      setProcessing(false);
      setProcessingLabel('');
    }
  };

  const handleContinueWithImageOnly = () => {
    if (!selectedImage) {
      setScanSession(null);
      router.push('/review');
      return;
    }
    setScanSession({
      imageUri: selectedImage.uri,
      ocrResult: null,
      createdAt: Date.now(),
    });
    router.push('/review');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="Receipt Scanner"
        subtitle={ocrAvailability.available ? ocrAvailability.engine : 'Dev build needed for OCR'}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* OCR Runtime Status */}
        <View
          style={[
            styles.statusBanner,
            ocrAvailability.available ? styles.statusReady : styles.statusWarn,
          ]}
        >
          <Ionicons
            name={ocrAvailability.available ? 'checkmark-circle-outline' : 'information-circle-outline'}
            size={18}
            color={ocrAvailability.available ? Palette.success : Palette.warning}
          />
          <Text
            style={[
              styles.statusText,
              { color: ocrAvailability.available ? '#A7F3D0' : '#FDE68A' },
            ]}
          >
            {ocrAvailability.available
              ? `${ocrAvailability.engine} is ready. Capture or select a receipt to extract real text on-device.`
              : ocrAvailability.reason}
          </Text>
        </View>

        {/* Image Preview or Scan Frame */}
        <View style={styles.previewCard}>
          {selectedImage ? (
            <>
              <Image
                source={{ uri: selectedImage.uri }}
                style={styles.previewImage}
                contentFit="contain"
              />

              <View style={styles.qualityRow}>
                <View
                  style={[
                    styles.qualityBadge,
                    {
                      backgroundColor: selectedImage.qualityOk
                        ? Palette.successSoft
                        : Palette.dangerSoft,
                    },
                  ]}
                >
                  <Ionicons
                    name={selectedImage.qualityOk ? 'checkmark-circle' : 'alert-circle'}
                    size={14}
                    color={selectedImage.qualityOk ? Palette.success : Palette.danger}
                  />
                  <Text
                    style={[
                      styles.qualityBadgeText,
                      { color: selectedImage.qualityOk ? Palette.success : Palette.danger },
                    ]}
                  >
                    {selectedImage.width}×{selectedImage.height}px{' '}
                    {selectedImage.qualityOk ? 'Ready' : 'Low Resolution'}
                  </Text>
                </View>

                <View style={styles.previewTools}>
                  <TouchableOpacity
                    style={styles.toolBtn}
                    onPress={() => void handleRotate()}
                    disabled={processing}
                    accessibilityLabel="Rotate image 90 degrees"
                  >
                    <Ionicons name="refresh-outline" size={16} color={Palette.primary} />
                    <Text style={styles.toolBtnText}>Rotate</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.toolBtn}
                    onPress={() => {
                      setSelectedImage(null);
                      setErrorMsg(null);
                    }}
                    disabled={processing}
                    accessibilityLabel="Clear selected image"
                  >
                    <Ionicons name="trash-outline" size={16} color={Palette.danger} />
                    <Text style={[styles.toolBtnText, { color: Palette.danger }]}>Clear</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {selectedImage.qualityWarnings.map((w) => (
                <Text key={w} style={styles.qualityWarningText}>
                  • {w}
                </Text>
              ))}
            </>
          ) : (
            <>
              <View style={styles.previewIcon}>
                <Ionicons name="receipt-outline" size={40} color={Palette.primary} />
              </View>
              <Text style={styles.previewTitle}>Ready to Scan</Text>
              <Text style={styles.previewSubtitle}>
                Place the receipt flat with bright lighting so merchant, date, line items, and totals are sharp.
              </Text>

              <View style={styles.scanFrame}>
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
                <Ionicons name="scan-outline" size={32} color={Palette.primary} />
                <Text style={styles.frameText}>Align receipt edges within frame</Text>
              </View>
            </>
          )}
        </View>

        {/* Error Box */}
        {errorMsg ? (
          <View style={styles.errorBox}>
            <Ionicons name="warning-outline" size={18} color={Palette.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* Processing Overlay Card */}
        {processing ? (
          <View style={styles.processingCard}>
            <ActivityIndicator color={Palette.primary} />
            <Text style={styles.processingText}>{processingLabel || 'Processing receipt...'}</Text>
          </View>
        ) : null}

        {/* Primary OCR Scan Button when image is selected */}
        {selectedImage ? (
          <TouchableOpacity
            style={[styles.scanNowButton, processing && styles.disabledBtn]}
            disabled={processing}
            activeOpacity={0.85}
            onPress={() => void handleScanReceipt()}
          >
            <Ionicons name="scan" size={20} color={Palette.primaryText} />
            <Text style={styles.scanNowText}>
              {ocrAvailability.available ? 'Extract Receipt Data (OCR)' : 'Continue with Image'}
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* Camera & Gallery Actions */}
        <View style={selectedImage ? styles.actionRowCompact : undefined}>
          <TouchableOpacity
            style={[
              selectedImage ? styles.compactBtn : styles.primaryAction,
              processing && styles.disabledBtn,
            ]}
            disabled={processing}
            activeOpacity={0.8}
            onPress={() => void handleTakePhoto()}
          >
            <View style={styles.actionIconWrap}>
              <Ionicons name="camera-outline" size={22} color="#FFFFFF" />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>
                {selectedImage ? 'Retake Photo' : 'Take a Photo'}
              </Text>
              {!selectedImage ? (
                <Text style={styles.actionSubtitle}>Capture receipt using device camera</Text>
              ) : null}
            </View>
            {!selectedImage ? (
              <Ionicons name="chevron-forward" size={20} color={Palette.primaryMuted} />
            ) : null}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              selectedImage ? styles.compactBtnSecondary : styles.secondaryAction,
              processing && styles.disabledBtn,
            ]}
            disabled={processing}
            activeOpacity={0.8}
            onPress={() => void handlePickFromGallery()}
          >
            <View style={[styles.actionIconWrap, { backgroundColor: Palette.infoSoft }]}>
              <Ionicons name="images-outline" size={22} color={Palette.info} />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>
                {selectedImage ? 'Replace Image' : 'Upload from Gallery'}
              </Text>
              {!selectedImage ? (
                <Text style={styles.actionSubtitle}>Select an existing receipt photo</Text>
              ) : null}
            </View>
            {!selectedImage ? (
              <Ionicons name="chevron-forward" size={20} color={Palette.textMuted} />
            ) : null}
          </TouchableOpacity>
        </View>

        {/* Manual / Skip OCR Link */}
        <TouchableOpacity
          style={styles.manualButton}
          disabled={processing}
          activeOpacity={0.8}
          onPress={handleContinueWithImageOnly}
        >
          <Ionicons name="create-outline" size={18} color={Palette.primary} />
          <Text style={styles.manualButtonText}>
            {selectedImage ? 'Skip OCR & Enter Details Manually' : 'Enter Receipt Manually'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomNav active="scanner" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Palette.bg },
  scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.xxl },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    padding: Space.md,
    marginBottom: Space.lg,
  },
  statusReady: { backgroundColor: Palette.successSoft, borderColor: '#1E5B48' },
  statusWarn: { backgroundColor: Palette.warningSoft, borderColor: '#5B4523' },
  statusText: { flex: 1, fontSize: 11, lineHeight: 16 },
  previewCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.lg,
    alignItems: 'center',
    marginBottom: Space.lg,
  },
  previewImage: {
    width: '100%',
    height: 300,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceMuted,
  },
  qualityRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Space.md,
    gap: Space.sm,
    flexWrap: 'wrap',
  },
  qualityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  qualityBadgeText: { fontSize: 11, fontWeight: '700' },
  previewTools: { flexDirection: 'row', gap: Space.sm },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 6,
    borderRadius: Radii.sm,
  },
  toolBtnText: { color: Palette.primary, fontSize: 11, fontWeight: '700' },
  qualityWarningText: {
    width: '100%',
    color: '#FDE68A',
    fontSize: 11,
    marginTop: Space.sm,
    lineHeight: 16,
  },
  previewIcon: {
    width: 72,
    height: 72,
    borderRadius: Radii.lg,
    backgroundColor: Palette.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Space.md,
  },
  previewTitle: { color: Palette.text, fontSize: 18, fontWeight: '700' },
  previewSubtitle: {
    color: Palette.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: Space.xs,
  },
  scanFrame: {
    width: '100%',
    height: 156,
    marginTop: Space.lg,
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  frameText: { color: Palette.textMuted, fontSize: 12, fontWeight: '500' },
  corner: { position: 'absolute', width: 24, height: 24, borderColor: Palette.primary },
  topLeft: { top: 12, left: 12, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 6 },
  topRight: { top: 12, right: 12, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 6 },
  bottomLeft: { bottom: 12, left: 12, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 6 },
  bottomRight: { bottom: 12, right: 12, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 6 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: '#5C2D36',
    borderRadius: Radii.md,
    padding: Space.md,
    marginBottom: Space.md,
  },
  errorText: { flex: 1, color: '#FCA5A5', fontSize: 12, lineHeight: 17 },
  processingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.md,
    backgroundColor: Palette.primarySoft,
    borderRadius: Radii.md,
    padding: Space.md,
    marginBottom: Space.md,
  },
  processingText: { color: Palette.primary, fontSize: 13, fontWeight: '600' },
  scanNowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    backgroundColor: Palette.primary,
    paddingVertical: Space.lg,
    borderRadius: Radii.md,
    marginBottom: Space.md,
  },
  scanNowText: { color: Palette.primaryText, fontSize: 15, fontWeight: '700' },
  actionRowCompact: { flexDirection: 'row', gap: Space.md, marginBottom: Space.md },
  compactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.primaryDeep,
    borderWidth: 1,
    borderColor: '#258782',
    borderRadius: Radii.md,
    padding: Space.md,
    gap: Space.sm,
  },
  compactBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: Space.md,
    gap: Space.sm,
  },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.primaryDeep,
    borderWidth: 1,
    borderColor: '#258782',
    borderRadius: Radii.lg,
    padding: Space.lg,
    marginBottom: Space.md,
    gap: Space.md,
  },
  secondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: Space.lg,
    marginBottom: Space.md,
    gap: Space.md,
  },
  actionIconWrap: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(11,18,32,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionContent: { flex: 1 },
  actionTitle: { color: Palette.text, fontSize: 14, fontWeight: '700' },
  actionSubtitle: { color: Palette.textSecondary, fontSize: 12, marginTop: 2 },
  manualButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingVertical: Space.md + 2,
    borderRadius: Radii.md,
    marginTop: Space.xs,
  },
  manualButtonText: { color: Palette.primary, fontSize: 13, fontWeight: '700' },
  disabledBtn: { opacity: 0.6 },
});
