import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import BottomNav from '@/components/BottomNav';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Palette, Radii, Space } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';
import { useExpenses } from '@/context/ExpenseContext';
import { computeBudgetProgress, getMonthSpendTotal } from '@/utils/analytics';
import {
  formatCurrency,
  formatDisplayDate,
  getCurrentMonthISO,
  getInitials,
} from '@/utils/format';

export default function DashboardScreen() {
  const router = useRouter();
  const { user, profile, defaultCurrency, isConfigured } = useAuth();
  const { receipts, budgets, loading, refreshing, error, refreshAll } = useExpenses();

  const currentMonthISO = getCurrentMonthISO();

  const summary = useMemo(() => {
    const total = receipts.reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0);
    const thisMonth = getMonthSpendTotal(receipts, currentMonthISO);
    const recent = receipts.slice(0, 5);
    const overallBudget = budgets.find(
      (b) => b.category_id === null && b.month.startsWith(currentMonthISO.slice(0, 7))
    );
    const overallProgress = overallBudget
      ? computeBudgetProgress([overallBudget], receipts)[0]
      : null;

    return {
      total,
      thisMonth,
      count: receipts.length,
      recent,
      overallProgress,
    };
  }, [receipts, budgets, currentMonthISO]);

  const greetingName = profile?.full_name || user?.email?.split('@')[0] || 'Welcome back';
  const initials = getInitials(profile?.full_name || user?.email);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refreshAll({ silent: true })}
            tintColor={Palette.primary}
            colors={[Palette.primary]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>SMART RECEIPT SCANNER</Text>
            <Text style={styles.heading} numberOfLines={1}>
              {user ? `Hi, ${greetingName}` : 'Your Expenses'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.profileButton}
            activeOpacity={0.75}
            onPress={() => router.push('/profile')}
            accessibilityLabel="Open profile"
          >
            <Text style={styles.profileText}>{initials}</Text>
          </TouchableOpacity>
        </View>

        <BackendStatusBanner />

        {/* Main Spending Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.cardLabel}>TOTAL RECORDED SPENDING</Text>
              <Text style={styles.totalAmount}>
                {formatCurrency(summary.total, defaultCurrency)}
              </Text>
            </View>
            <View style={styles.heroIconWrap}>
              <Ionicons name="wallet-outline" size={24} color={Palette.primary} />
            </View>
          </View>

          <Text style={styles.cardSubtext}>
            {isConfigured && user
              ? 'Calculated live from your saved receipts'
              : 'Connect Supabase & sign in to sync real expenses'}
          </Text>

          <View style={styles.cardFooter}>
            <View style={styles.footerMetric}>
              <Text style={styles.footerLabel}>THIS MONTH</Text>
              <Text style={styles.footerValue}>
                {formatCurrency(summary.thisMonth, defaultCurrency)}
              </Text>
            </View>
            <View style={styles.footerDivider} />
            <View style={styles.footerMetric}>
              <Text style={styles.footerLabel}>RECEIPTS</Text>
              <Text style={styles.footerValue}>{summary.count}</Text>
            </View>
          </View>
        </View>

        {/* Overall Budget Progress Strip */}
        {summary.overallProgress ? (
          <TouchableOpacity
            style={styles.budgetCard}
            activeOpacity={0.8}
            onPress={() => router.push('/budgets')}
          >
            <View style={styles.budgetRow}>
              <View style={styles.budgetTitleRow}>
                <Ionicons
                  name={
                    summary.overallProgress.status === 'exceeded'
                      ? 'warning-outline'
                      : 'shield-checkmark-outline'
                  }
                  size={18}
                  color={
                    summary.overallProgress.status === 'exceeded'
                      ? Palette.danger
                      : summary.overallProgress.status === 'warning'
                        ? Palette.warning
                        : Palette.primary
                  }
                />
                <Text style={styles.budgetTitle}>Monthly Budget</Text>
              </View>
              <Text
                style={[
                  styles.budgetPercent,
                  {
                    color:
                      summary.overallProgress.status === 'exceeded'
                        ? Palette.danger
                        : summary.overallProgress.status === 'warning'
                          ? Palette.warning
                          : Palette.primary,
                  },
                ]}
              >
                {summary.overallProgress.percentUsed.toFixed(0)}% used
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(100, summary.overallProgress.percentUsed)}%`,
                    backgroundColor:
                      summary.overallProgress.status === 'exceeded'
                        ? Palette.danger
                        : summary.overallProgress.status === 'warning'
                          ? Palette.warning
                          : Palette.primary,
                  },
                ]}
              />
            </View>
            <Text style={styles.budgetMeta}>
              {summary.overallProgress.remaining >= 0
                ? `${formatCurrency(summary.overallProgress.remaining, summary.overallProgress.budget.currency)} remaining of ${formatCurrency(summary.overallProgress.budget.amount, summary.overallProgress.budget.currency)}`
                : `Exceeded by ${formatCurrency(Math.abs(summary.overallProgress.remaining), summary.overallProgress.budget.currency)}`}
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          <TouchableOpacity
            style={[styles.quickTile, styles.quickTilePrimary]}
            activeOpacity={0.8}
            onPress={() => router.push('/scanner')}
          >
            <View style={[styles.quickIcon, { backgroundColor: 'rgba(66,214,190,0.18)' }]}>
              <Ionicons name="scan-outline" size={22} color={Palette.primary} />
            </View>
            <Text style={styles.quickLabel}>Scan Receipt</Text>
            <Text style={styles.quickHint}>Camera or gallery</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickTile}
            activeOpacity={0.8}
            onPress={() => router.push('/review')}
          >
            <View style={[styles.quickIcon, { backgroundColor: Palette.infoSoft }]}>
              <Ionicons name="add-circle-outline" size={22} color={Palette.info} />
            </View>
            <Text style={styles.quickLabel}>Add Expense</Text>
            <Text style={styles.quickHint}>Manual entry</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickTile}
            activeOpacity={0.8}
            onPress={() => router.push('/budgets')}
          >
            <View style={[styles.quickIcon, { backgroundColor: Palette.warningSoft }]}>
              <Ionicons name="pie-chart-outline" size={22} color={Palette.warning} />
            </View>
            <Text style={styles.quickLabel}>Budgets</Text>
            <Text style={styles.quickHint}>Monthly limits</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickTile}
            activeOpacity={0.8}
            onPress={() => router.push('/analytics')}
          >
            <View style={[styles.quickIcon, { backgroundColor: 'rgba(177,138,255,0.16)' }]}>
              <Ionicons name="trending-up-outline" size={22} color={Palette.purple} />
            </View>
            <Text style={styles.quickLabel}>Analytics</Text>
            <Text style={styles.quickHint}>Spending trends</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Expenses */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Expenses</Text>
          <TouchableOpacity onPress={() => router.push('/history')}>
            <Text style={styles.seeAll}>See All →</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <LoadingState label="Loading your receipts..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void refreshAll()} />
        ) : summary.recent.length > 0 ? (
          summary.recent.map((item) => {
            const catColor = item.category?.color ?? Palette.primary;
            const catIcon = (item.category?.icon ?? 'receipt-outline') as keyof typeof Ionicons.glyphMap;
            return (
              <TouchableOpacity
                key={item.id}
                style={styles.expenseCard}
                activeOpacity={0.75}
                onPress={() =>
                  router.push({ pathname: '/expense/[id]', params: { id: item.id } })
                }
              >
                <View style={[styles.expenseIcon, { backgroundColor: `${catColor}22` }]}>
                  <Ionicons name={catIcon} size={20} color={catColor} />
                </View>

                <View style={styles.expenseInfo}>
                  <Text style={styles.expenseName} numberOfLines={1}>
                    {item.merchant_name}
                  </Text>
                  <Text style={styles.expenseDate}>
                    {formatDisplayDate(item.purchase_date)}
                    {item.category?.name ? ` • ${item.category.name}` : ''}
                  </Text>
                </View>

                <View style={styles.expenseRight}>
                  <Text style={styles.expenseAmount}>
                    {formatCurrency(item.total_amount, item.currency)}
                  </Text>
                  <Ionicons name="chevron-forward" size={14} color={Palette.textDim} />
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <EmptyState
            icon="receipt-outline"
            title="No receipts yet"
            message={
              isConfigured && user
                ? 'Scan your first receipt or add an expense manually to see real-time spending here.'
                : 'Once Supabase is connected and you sign in, your real scanned receipts will appear here.'
            }
            actionLabel={isConfigured && user ? 'Scan First Receipt' : 'Open Setup'}
            onAction={() => router.push(isConfigured && user ? '/scanner' : '/settings')}
          />
        )}
      </ScrollView>

      <BottomNav active="home" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  scrollContent: {
    paddingBottom: Space.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Space.xl,
    paddingTop: Space.md,
    marginBottom: Space.lg,
  },
  headerText: {
    flex: 1,
    marginRight: Space.md,
  },
  greeting: {
    color: Palette.primary,
    fontSize: 10,
    letterSpacing: 1.6,
    fontWeight: '700',
  },
  heading: {
    color: Palette.text,
    fontSize: 26,
    fontWeight: '700',
    marginTop: 4,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Palette.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A595F',
  },
  profileText: {
    color: Palette.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  heroCard: {
    marginHorizontal: Space.xl,
    backgroundColor: Palette.primaryDeep,
    padding: Space.xl,
    borderRadius: Radii.xl,
    marginBottom: Space.lg,
    borderWidth: 1,
    borderColor: '#258782',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(11,18,32,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: {
    color: Palette.primaryMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.3,
  },
  totalAmount: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
    marginTop: Space.xs + 2,
  },
  cardSubtext: {
    color: '#CDEBE5',
    fontSize: 12,
    marginTop: Space.xs,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
    marginTop: Space.lg,
    paddingTop: Space.md + 2,
  },
  footerMetric: {
    flex: 1,
  },
  footerDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginHorizontal: Space.md,
  },
  footerLabel: {
    color: Palette.primaryMuted,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  footerValue: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 4,
  },
  budgetCard: {
    marginHorizontal: Space.xl,
    marginBottom: Space.lg,
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.lg,
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Space.sm + 2,
  },
  budgetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  budgetTitle: {
    color: Palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  budgetPercent: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    backgroundColor: Palette.surfaceHighlight,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
  },
  budgetMeta: {
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: Space.sm,
  },
  sectionTitle: {
    color: Palette.text,
    fontSize: 17,
    fontWeight: '700',
    marginHorizontal: Space.xl,
    marginBottom: Space.md,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Space.xl,
    gap: Space.md,
    marginBottom: Space.xl,
  },
  quickTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.lg,
  },
  quickTilePrimary: {
    borderColor: '#255D63',
    backgroundColor: '#122634',
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Space.md,
  },
  quickLabel: {
    color: Palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  quickHint: {
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: Space.xl,
  },
  seeAll: {
    color: Palette.primary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: Space.md,
  },
  expenseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    marginHorizontal: Space.xl,
    marginBottom: Space.sm + 2,
    padding: Space.md + 2,
    borderRadius: Radii.md,
    gap: Space.md,
  },
  expenseIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.sm + 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expenseInfo: {
    flex: 1,
  },
  expenseName: {
    color: Palette.text,
    fontWeight: '600',
    fontSize: 14,
  },
  expenseDate: {
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 3,
  },
  expenseRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  expenseAmount: {
    color: Palette.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
