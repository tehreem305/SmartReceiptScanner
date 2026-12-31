import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Palette, Radii, Space } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';
import { getOcrAvailability } from '@/services/ocrService';
import { CurrencyCode, SUPPORTED_CURRENCIES } from '@/types/receipt';

export default function SettingsScreen() {
  const { isConfigured, user, defaultCurrency, savePreferences } = useAuth();
  const ocrAvailability = getOcrAvailability();

  const handleCurrencyChange = async (code: CurrencyCode) => {
    try {
      await savePreferences({ default_currency: code });
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to save default currency.'
      );
    }
  };

  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Settings" subtitle="App & backend configuration" showBack />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Supabase Status */}
        <View style={styles.card}>
          <View style={styles.rowHeader}>
            <Ionicons
              name={isConfigured ? 'checkmark-circle' : 'cloud-offline-outline'}
              size={20}
              color={isConfigured ? Palette.success : Palette.warning}
            />
            <Text style={styles.cardTitle}>Supabase Backend</Text>
          </View>
          <Text style={styles.bodyText}>
            {isConfigured
              ? user
                ? `Connected and authenticated as ${user.email}.`
                : 'Connected. Sign in on the Profile screen to sync your receipts.'
              : 'Not configured yet. Copy .env.example to .env and provide EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.'}
          </Text>
        </View>

        {/* OCR Status */}
        <View style={styles.card}>
          <View style={styles.rowHeader}>
            <Ionicons
              name={ocrAvailability.available ? 'checkmark-circle' : 'scan-outline'}
              size={20}
              color={ocrAvailability.available ? Palette.success : Palette.warning}
            />
            <Text style={styles.cardTitle}>Receipt OCR Engine</Text>
          </View>
          <Text style={styles.bodyText}>
            {ocrAvailability.available
              ? `${ocrAvailability.engine} is active on this device using expo-text-extractor (on-device Google ML Kit / Apple Vision).`
              : ocrAvailability.reason}
          </Text>
        </View>

        {/* Default Currency */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Default Currency</Text>
          <Text style={styles.caption}>
            Used for totals, analytics, and new receipt entries.
          </Text>
          <View style={styles.currencyGrid}>
            {SUPPORTED_CURRENCIES.map((c) => {
              const active = defaultCurrency === c.code;
              return (
                <TouchableOpacity
                  key={c.code}
                  style={[styles.currencyBtn, active && styles.currencyBtnActive]}
                  onPress={() => void handleCurrencyChange(c.code)}
                >
                  <Text style={[styles.currencyCode, active && styles.currencyCodeActive]}>
                    {c.code}
                  </Text>
                  <Text style={styles.currencySymbol}>{c.symbol}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Security & App Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Security & About</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Version</Text>
            <Text style={styles.infoValue}>{version}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Session Storage</Text>
            <Text style={styles.infoValue}>Expo SecureStore (encrypted)</Text>
          </View>
          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.infoLabel}>Row Level Security</Text>
            <Text style={styles.infoValue}>Enabled on all tables</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Palette.bg },
  scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.xxxl },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.lg,
    marginBottom: Space.lg,
  },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, marginBottom: Space.sm },
  cardTitle: { color: Palette.text, fontSize: 15, fontWeight: '700' },
  caption: { color: Palette.textMuted, fontSize: 12, marginTop: 4, marginBottom: Space.md },
  bodyText: { color: Palette.textSecondary, fontSize: 12, lineHeight: 19 },
  currencyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  currencyBtn: {
    width: '23%',
    flexGrow: 1,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm + 2,
    paddingVertical: Space.md,
    alignItems: 'center',
  },
  currencyBtnActive: {
    backgroundColor: Palette.primarySoft,
    borderColor: Palette.primary,
  },
  currencyCode: { color: Palette.text, fontSize: 13, fontWeight: '700' },
  currencyCodeActive: { color: Palette.primary },
  currencySymbol: { color: Palette.textMuted, fontSize: 11, marginTop: 2 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Space.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  infoLabel: { color: Palette.textMuted, fontSize: 13 },
  infoValue: { color: Palette.text, fontSize: 12, fontWeight: '600' },
});
