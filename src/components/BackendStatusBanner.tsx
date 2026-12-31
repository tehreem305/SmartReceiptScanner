import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Palette, Radii, Space } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';

export function BackendStatusBanner({ compact = false }: { compact?: boolean }) {
  const { isConfigured, user } = useAuth();
  const router = useRouter();

  if (isConfigured && user) return null;

  const isPendingConfig = !isConfigured;

  return (
    <TouchableOpacity
      style={[
        styles.banner,
        isPendingConfig ? styles.warningBanner : styles.infoBanner,
        compact && styles.compact,
      ]}
      activeOpacity={0.85}
      onPress={() => router.push(isPendingConfig ? '/settings' : '/auth')}
    >
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: isPendingConfig ? Palette.warningSoft : Palette.infoSoft },
        ]}
      >
        <Ionicons
          name={isPendingConfig ? 'cloud-offline-outline' : 'person-circle-outline'}
          size={20}
          color={isPendingConfig ? Palette.warning : Palette.info}
        />
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>
          {isPendingConfig ? 'Supabase Connection Pending' : 'Sign In to Sync Receipts'}
        </Text>
        <Text style={styles.subtitle}>
          {isPendingConfig
            ? 'Add your Supabase Project URL & publishable key to enable auth, cloud storage, and real expense syncing.'
            : 'Sign in or create an account to save scanned receipts and track budgets securely.'}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color={Palette.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Space.xl,
    marginBottom: Space.lg,
    padding: Space.md + 2,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Space.md,
  },
  compact: {
    marginBottom: Space.md,
    padding: Space.md,
  },
  warningBanner: {
    backgroundColor: '#221C14',
    borderColor: '#5B4523',
  },
  infoBanner: {
    backgroundColor: '#132036',
    borderColor: '#2B4670',
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  subtitle: {
    color: Palette.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
});
