import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNav from '@/components/BottomNav';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Palette, Radii, Space } from '@/constants/design';

export default function ScannerScreen() {
  const router = useRouter();

  const handleOcrPendingNotice = (source: 'Camera' | 'Gallery') => {
    Alert.alert(
      `${source} OCR Scheduled for Day 2`,
      'Real camera capture, gallery selection, and on-device OCR extraction will be integrated in Day 2 using a compatible Expo development build.\n\nIn the meantime, you can enter a receipt manually to test review & validation.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Manual Entry', onPress: () => router.push('/review') },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Receipt Scanner" subtitle="Capture & extract details" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Status Chip */}
        <View style={styles.phaseNotice}>
          <Ionicons name="construct-outline" size={16} color={Palette.warning} />
          <Text style={styles.phaseNoticeText}>
            Day 1 Foundation UI — Real camera, gallery & OCR engine integration begins in Day 2.
          </Text>
        </View>

        {/* Preview Frame */}
        <View style={styles.previewCard}>
          <View style={styles.previewIcon}>
            <Ionicons name="receipt-outline" size={40} color={Palette.primary} />
          </View>
          <Text style={styles.previewTitle}>Ready to Scan</Text>
          <Text style={styles.previewSubtitle}>
            Position the receipt flat with bright lighting so merchant, date, line items, and totals are sharp.
          </Text>

          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
            <Ionicons name="scan-outline" size={32} color={Palette.primary} />
            <Text style={styles.frameText}>Align receipt edges within frame</Text>
          </View>
        </View>

        {/* Actions */}
        <TouchableOpacity
          style={styles.primaryAction}
          activeOpacity={0.8}
          onPress={() => handleOcrPendingNotice('Camera')}
        >
          <View style={styles.actionIconWrap}>
            <Ionicons name="camera-outline" size={24} color="#FFFFFF" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Take a Photo</Text>
            <Text style={styles.actionSubtitle}>Capture receipt using device camera</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Palette.primaryMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryAction}
          activeOpacity={0.8}
          onPress={() => handleOcrPendingNotice('Gallery')}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: Palette.infoSoft }]}>
            <Ionicons name="images-outline" size={24} color={Palette.info} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Upload from Gallery</Text>
            <Text style={styles.actionSubtitle}>Select an existing receipt photo</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Palette.textMuted} />
        </TouchableOpacity>

        {/* Quality Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>Best Scan Quality Tips</Text>
          {[
            'Place the receipt on a dark, flat surface.',
            'Avoid shadows, glare, and tilted angles.',
            'Keep the full receipt from header to total visible.',
          ].map((tip) => (
            <View key={tip} style={styles.tipRow}>
              <Ionicons name="checkmark-circle" size={16} color={Palette.primary} />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.manualButton}
          activeOpacity={0.85}
          onPress={() => router.push('/review')}
        >
          <Ionicons name="create-outline" size={18} color={Palette.primaryText} />
          <Text style={styles.manualButtonText}>Enter Receipt Manually</Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomNav active="scanner" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  scrollContent: {
    paddingHorizontal: Space.xl,
    paddingBottom: Space.xxl,
  },
  phaseNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    backgroundColor: Palette.warningSoft,
    borderWidth: 1,
    borderColor: '#5B4523',
    borderRadius: Radii.md,
    padding: Space.md,
    marginBottom: Space.lg,
  },
  phaseNoticeText: {
    flex: 1,
    color: '#FDE68A',
    fontSize: 11,
    lineHeight: 16,
  },
  previewCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.xl,
    alignItems: 'center',
    marginBottom: Space.lg,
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
  previewTitle: {
    color: Palette.text,
    fontSize: 18,
    fontWeight: '700',
  },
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
  frameText: {
    color: Palette.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: Palette.primary,
  },
  topLeft: { top: 12, left: 12, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 6 },
  topRight: { top: 12, right: 12, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 6 },
  bottomLeft: { bottom: 12, left: 12, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 6 },
  bottomRight: { bottom: 12, right: 12, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 6 },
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
    marginBottom: Space.lg,
    gap: Space.md,
  },
  actionIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(11,18,32,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    color: Palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  actionSubtitle: {
    color: Palette.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  tipsCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.lg,
    gap: Space.sm + 2,
    marginBottom: Space.xl,
  },
  tipsTitle: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  tipText: {
    flex: 1,
    color: Palette.textMuted,
    fontSize: 12,
  },
  manualButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    backgroundColor: Palette.primary,
    paddingVertical: Space.lg,
    borderRadius: Radii.md,
  },
  manualButtonText: {
    color: Palette.primaryText,
    fontSize: 15,
    fontWeight: '700',
  },
});
