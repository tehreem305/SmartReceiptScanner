import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Palette, Radii, Space } from '@/constants/design';

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Palette.primary} />
      <Text style={styles.subtitle}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  icon = 'receipt-outline',
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={28} color={Palette.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <TouchableOpacity style={styles.primaryBtn} onPress={onAction} activeOpacity={0.8}>
          <Text style={styles.primaryBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={[styles.card, styles.errorCard]}>
      <View style={[styles.iconCircle, styles.errorIconCircle]}>
        <Ionicons name="alert-circle-outline" size={28} color={Palette.danger} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.8}>
          <Ionicons name="refresh-outline" size={16} color={Palette.text} />
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: Space.md,
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.xxl,
    alignItems: 'center',
    marginHorizontal: Space.xl,
    marginVertical: Space.sm,
  },
  errorCard: {
    borderColor: '#5C2D36',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radii.md,
    backgroundColor: Palette.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Space.md,
  },
  errorIconCircle: {
    backgroundColor: Palette.dangerSoft,
  },
  title: {
    color: Palette.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: Palette.textMuted,
    fontSize: 13,
  },
  message: {
    color: Palette.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: Space.xs,
  },
  primaryBtn: {
    backgroundColor: Palette.primary,
    paddingHorizontal: Space.xl,
    paddingVertical: Space.md,
    borderRadius: Radii.md,
    marginTop: Space.lg,
  },
  primaryBtnText: {
    color: Palette.primaryText,
    fontSize: 13,
    fontWeight: '700',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.surfaceElevated,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm + 2,
    borderRadius: Radii.md,
    marginTop: Space.lg,
  },
  retryBtnText: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
});
