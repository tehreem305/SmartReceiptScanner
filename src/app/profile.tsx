import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNav from '@/components/BottomNav';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Palette, Radii, Space } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';
import { useExpenses } from '@/context/ExpenseContext';
import { getInitials } from '@/utils/format';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, profile, isConfigured, defaultCurrency, signOut } = useAuth();
  const { receipts, budgets } = useExpenses();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Smart Receipt Scanner?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Unable to sign out.');
          }
        },
      },
    ]);
  };

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Guest User';
  const initials = getInitials(profile?.full_name || user?.email);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="Profile"
        subtitle="Account & preferences"
        rightElement={
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => router.push('/settings')}
            accessibilityLabel="Open settings"
          >
            <Ionicons name="settings-outline" size={20} color={Palette.primary} />
          </TouchableOpacity>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Account Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.email}>{user?.email ?? 'Not signed in'}</Text>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      isConfigured && user
                        ? Palette.success
                        : isConfigured
                          ? Palette.info
                          : Palette.warning,
                  },
                ]}
              />
              <Text style={styles.statusLabel}>
                {isConfigured && user
                  ? 'Supabase Connected'
                  : isConfigured
                    ? 'Ready to Sign In'
                    : 'Supabase Pending Setup'}
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{receipts.length}</Text>
            <Text style={styles.statLabel}>Receipts</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{budgets.length}</Text>
            <Text style={styles.statLabel}>Budgets</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{defaultCurrency}</Text>
            <Text style={styles.statLabel}>Currency</Text>
          </View>
        </View>

        {/* Menu Links */}
        <View style={styles.menuCard}>
          <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/budgets')}>
            <View style={[styles.menuIcon, { backgroundColor: Palette.warningSoft }]}>
              <Ionicons name="pie-chart-outline" size={20} color={Palette.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Manage Budgets</Text>
              <Text style={styles.menuSubtitle}>Monthly & category spending limits</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Palette.textDim} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/history')}>
            <View style={[styles.menuIcon, { backgroundColor: Palette.primarySoft }]}>
              <Ionicons name="receipt-outline" size={20} color={Palette.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>All Receipts</Text>
              <Text style={styles.menuSubtitle}>Search, filter & edit records</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Palette.textDim} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuRow, { borderBottomWidth: 0 }]}
            onPress={() => router.push('/settings')}
          >
            <View style={[styles.menuIcon, { backgroundColor: Palette.infoSoft }]}>
              <Ionicons name="settings-outline" size={20} color={Palette.info} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Settings & Backend Status</Text>
              <Text style={styles.menuSubtitle}>Currency, OCR & Supabase setup</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Palette.textDim} />
          </TouchableOpacity>
        </View>

        {/* Auth Button */}
        {user ? (
          <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
            <Ionicons name="log-out-outline" size={19} color={Palette.danger} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.signInBtn} onPress={() => router.push('/auth')}>
            <Ionicons name="log-in-outline" size={19} color={Palette.primaryText} />
            <Text style={styles.signInText}>
              {isConfigured ? 'Sign In / Create Account' : 'View Auth Screen'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <BottomNav active="profile" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Palette.bg },
  scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.xxl },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
    backgroundColor: Palette.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.xl,
    marginBottom: Space.lg,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: Radii.lg,
    backgroundColor: Palette.primarySoft,
    borderWidth: 1,
    borderColor: '#2A595F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Palette.primary, fontSize: 22, fontWeight: '700' },
  name: { color: Palette.text, fontSize: 18, fontWeight: '700' },
  email: { color: Palette.textMuted, fontSize: 12, marginTop: 2 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Space.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusLabel: { color: Palette.textSecondary, fontSize: 11, fontWeight: '600' },
  statsRow: { flexDirection: 'row', gap: Space.md, marginBottom: Space.lg },
  statBox: {
    flex: 1,
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingVertical: Space.lg,
    alignItems: 'center',
  },
  statVal: { color: Palette.primary, fontSize: 20, fontWeight: '700' },
  statLabel: { color: Palette.textMuted, fontSize: 11, marginTop: 4 },
  menuCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Space.xl,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.lg,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  menuIcon: { width: 40, height: 40, borderRadius: Radii.sm + 2, alignItems: 'center', justifyContent: 'center' },
  menuTitle: { color: Palette.text, fontSize: 14, fontWeight: '600' },
  menuSubtitle: { color: Palette.textMuted, fontSize: 11, marginTop: 2 },
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    backgroundColor: Palette.primary,
    paddingVertical: Space.lg,
    borderRadius: Radii.md,
  },
  signInText: { color: Palette.primaryText, fontSize: 15, fontWeight: '700' },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: '#5C2D36',
    paddingVertical: Space.lg,
    borderRadius: Radii.md,
  },
  signOutText: { color: Palette.danger, fontSize: 15, fontWeight: '700' },
});
