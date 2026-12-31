import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import BottomNav from '@/components/BottomNav';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Palette, Radii, Space } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';
import { useExpenses } from '@/context/ExpenseContext';
import { PeriodFilter } from '@/types/receipt';
import { computeAnalytics } from '@/utils/analytics';
import { formatCompactAmount, formatCurrency } from '@/utils/format';

export default function AnalyticsScreen() {
  const router = useRouter();
  const { defaultCurrency, user, isConfigured } = useAuth();
  const { receipts, categories, loading, error, refreshAll } = useExpenses();
  const [period, setPeriod] = useState<PeriodFilter>('Month');
  const [selectedBarKey, setSelectedBarKey] = useState<string | null>(null);

  const summary = useMemo(
    () => computeAnalytics(receipts, categories, period),
    [receipts, categories, period]
  );

  const maxBar = useMemo(
    () => Math.max(1, ...summary.bars.map((b) => b.amount)),
    [summary.bars]
  );

  const activeBar = useMemo(
    () => summary.bars.find((b) => b.key === selectedBarKey) ?? null,
    [summary.bars, selectedBarKey]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="Analytics"
        subtitle="Real-time insights from your receipts"
        rightElement={
          <TouchableOpacity
            style={styles.budgetShortcut}
            onPress={() => router.push('/budgets')}
            accessibilityLabel="Manage budgets"
          >
            <Ionicons name="pie-chart-outline" size={20} color={Palette.primary} />
          </TouchableOpacity>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <BackendStatusBanner compact />

        {/* Period Filter */}
        <View style={styles.filterContainer}>
          {(['Week', 'Month', 'Year'] as PeriodFilter[]).map((item) => (
            <TouchableOpacity
              key={item}
              style={[styles.filterButton, period === item && styles.activeFilter]}
              onPress={() => {
                setPeriod(item);
                setSelectedBarKey(null);
              }}
            >
              <Text style={[styles.filterText, period === item && styles.activeFilterText]}>
                This {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <LoadingState label="Calculating analytics..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void refreshAll()} />
        ) : receipts.length === 0 ? (
          <EmptyState
            icon="bar-chart-outline"
            title="No spending data yet"
            message={
              isConfigured && user
                ? 'Save your first receipt to unlock live daily, weekly, and monthly analytics.'
                : 'Connect Supabase and sign in so analytics calculate from your real stored receipts.'
            }
            actionLabel={isConfigured && user ? 'Add Receipt' : 'Open Setup'}
            onAction={() => router.push(isConfigured && user ? '/scanner' : '/settings')}
          />
        ) : (
          <>
            {/* Total Card */}
            <View style={styles.totalCard}>
              <Text style={styles.cardLabel}>TOTAL SPENDING ({period.toUpperCase()})</Text>
              <Text style={styles.totalAmount}>
                {formatCurrency(summary.total, defaultCurrency)}
              </Text>

              {summary.changePercent !== null ? (
                <View style={styles.changeRow}>
                  <View
                    style={[
                      styles.changeBadge,
                      {
                        backgroundColor:
                          summary.changePercent > 0
                            ? 'rgba(248,113,113,0.22)'
                            : 'rgba(52,211,153,0.22)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.changeBadgeText,
                        {
                          color: summary.changePercent > 0 ? '#FCA5A5' : '#6EE7B7',
                        },
                      ]}
                    >
                      {summary.changePercent > 0 ? '↗' : '↘'}{' '}
                      {Math.abs(summary.changePercent).toFixed(1)}%
                    </Text>
                  </View>
                  <Text style={styles.changeText}>vs previous {period.toLowerCase()}</Text>
                </View>
              ) : (
                <Text style={styles.changeText}>
                  No prior {period.toLowerCase()} records for comparison yet
                </Text>
              )}

              <View style={styles.totalFooter}>
                <View>
                  <Text style={styles.footerLabel}>DAILY AVERAGE</Text>
                  <Text style={styles.footerValue}>
                    {formatCurrency(summary.dailyAverage, defaultCurrency)}
                  </Text>
                </View>
                <View>
                  <Text style={styles.footerLabel}>RECEIPTS</Text>
                  <Text style={styles.footerValue}>{summary.receiptCount}</Text>
                </View>
              </View>
            </View>

            {/* Interactive Bar Chart */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Spending Trends</Text>
                  <Text style={styles.sectionSubtitle}>Tap any bar to inspect details</Text>
                </View>
                <Ionicons name="trending-up-outline" size={22} color={Palette.primary} />
              </View>

              {activeBar ? (
                <View style={styles.tooltip}>
                  <Text style={styles.tooltipLabel}>{activeBar.label}</Text>
                  <Text style={styles.tooltipValue}>
                    {formatCurrency(activeBar.amount, defaultCurrency)} ({activeBar.count}{' '}
                    receipt{activeBar.count === 1 ? '' : 's'})
                  </Text>
                </View>
              ) : null}

              <View style={styles.chart}>
                {summary.bars.map((bar) => {
                  const selected = selectedBarKey === bar.key;
                  const heightPct = bar.amount > 0 ? Math.max(8, (bar.amount / maxBar) * 100) : 2;
                  return (
                    <TouchableOpacity
                      key={bar.key}
                      style={styles.barColumn}
                      activeOpacity={0.75}
                      onPress={() => setSelectedBarKey(selected ? null : bar.key)}
                    >
                      <Text style={styles.barValue}>
                        {bar.amount > 0 ? formatCompactAmount(bar.amount) : ''}
                      </Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.bar,
                            {
                              height: `${heightPct}%`,
                              backgroundColor: selected
                                ? Palette.primary
                                : bar.amount > 0
                                  ? '#257075'
                                  : Palette.surfaceHighlight,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.barLabel, selected && styles.barLabelActive]}>
                        {bar.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Category Breakdown */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Category Breakdown</Text>
              <Text style={styles.sectionSubtitle}>Actual distribution across categories</Text>

              {summary.categoryBreakdown.length === 0 ? (
                <Text style={styles.emptyInline}>No receipts in this period.</Text>
              ) : (
                summary.categoryBreakdown.map((item) => (
                  <View style={styles.categoryItem} key={item.categoryId ?? 'uncategorized'}>
                    <View style={styles.categoryTop}>
                      <View style={styles.categoryNameRow}>
                        <View style={[styles.categoryIcon, { backgroundColor: `${item.color}22` }]}>
                          <Ionicons
                            name={item.icon as keyof typeof Ionicons.glyphMap}
                            size={16}
                            color={item.color}
                          />
                        </View>
                        <View>
                          <Text style={styles.categoryName}>{item.name}</Text>
                          <Text style={styles.categoryCount}>
                            {item.count} receipt{item.count === 1 ? '' : 's'}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.categoryRight}>
                        <Text style={styles.categoryAmount}>
                          {formatCurrency(item.amount, defaultCurrency)}
                        </Text>
                        <Text style={styles.percentage}>{item.percentage.toFixed(0)}%</Text>
                      </View>
                    </View>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${item.percentage}%`, backgroundColor: item.color },
                        ]}
                      />
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* Insights */}
            {summary.highestCategory || summary.highestReceipt ? (
              <>
                <Text style={styles.insightsHeading}>Spending Insights</Text>
                {summary.highestCategory ? (
                  <View style={styles.insightCard}>
                    <View style={[styles.insightIcon, { backgroundColor: `${summary.highestCategory.color}22` }]}>
                      <Ionicons name="trophy-outline" size={22} color={summary.highestCategory.color} />
                    </View>
                    <View style={styles.insightContent}>
                      <Text style={styles.insightTitle}>Top Category</Text>
                      <Text style={styles.insightDesc}>
                        {summary.highestCategory.name} accounts for{' '}
                        {summary.highestCategory.percentage.toFixed(0)}% of your spending.
                      </Text>
                      <Text style={styles.insightAmount}>
                        {formatCurrency(summary.highestCategory.amount, defaultCurrency)}
                      </Text>
                    </View>
                  </View>
                ) : null}

                {summary.highestReceipt ? (
                  <TouchableOpacity
                    style={styles.insightCard}
                    activeOpacity={0.8}
                    onPress={() =>
                      router.push({
                        pathname: '/expense/[id]',
                        params: { id: summary.highestReceipt!.id },
                      })
                    }
                  >
                    <View style={[styles.insightIcon, { backgroundColor: Palette.infoSoft }]}>
                      <Ionicons name="receipt-outline" size={22} color={Palette.info} />
                    </View>
                    <View style={styles.insightContent}>
                      <Text style={styles.insightTitle}>Largest Receipt</Text>
                      <Text style={styles.insightDesc}>
                        Recorded at {summary.highestReceipt.merchant_name}.
                      </Text>
                      <Text style={styles.insightAmount}>
                        {formatCurrency(
                          summary.highestReceipt.total_amount,
                          summary.highestReceipt.currency
                        )}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : null}
              </>
            ) : null}
          </>
        )}
      </ScrollView>

      <BottomNav active="analytics" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Palette.bg },
  scrollContent: { paddingBottom: Space.xxl },
  budgetShortcut: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterContainer: {
    flexDirection: 'row',
    marginHorizontal: Space.xl,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 4,
    borderRadius: Radii.md,
    marginBottom: Space.lg,
  },
  filterButton: {
    flex: 1,
    paddingVertical: Space.sm + 2,
    alignItems: 'center',
    borderRadius: Radii.sm,
  },
  activeFilter: { backgroundColor: Palette.primaryDeep },
  filterText: { color: Palette.textMuted, fontSize: 12, fontWeight: '600' },
  activeFilterText: { color: '#FFFFFF', fontWeight: '700' },
  totalCard: {
    backgroundColor: Palette.primaryDeep,
    marginHorizontal: Space.xl,
    padding: Space.xl,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: '#258782',
    marginBottom: Space.lg,
  },
  cardLabel: { color: Palette.primaryMuted, fontSize: 10, letterSpacing: 1.2, fontWeight: '700' },
  totalAmount: { color: '#FFFFFF', fontSize: 30, fontWeight: '700', marginTop: 8 },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, marginTop: Space.sm },
  changeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radii.xs },
  changeBadgeText: { fontSize: 11, fontWeight: '700' },
  changeText: { color: '#CDEBE5', fontSize: 11, marginTop: 4 },
  totalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
    marginTop: Space.lg,
    paddingTop: Space.md,
  },
  footerLabel: { color: Palette.primaryMuted, fontSize: 10, fontWeight: '600' },
  footerValue: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', marginTop: 4 },
  sectionCard: {
    backgroundColor: Palette.surface,
    marginHorizontal: Space.xl,
    padding: Space.lg,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Space.lg,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: Palette.text, fontSize: 16, fontWeight: '700' },
  sectionSubtitle: { color: Palette.textMuted, fontSize: 11, marginTop: 3 },
  tooltip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Palette.primarySoft,
    borderRadius: Radii.sm,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    marginTop: Space.md,
  },
  tooltipLabel: { color: Palette.primary, fontSize: 12, fontWeight: '700' },
  tooltipValue: { color: Palette.text, fontSize: 12, fontWeight: '600' },
  chart: {
    height: 176,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: Space.lg,
    gap: 2,
  },
  barColumn: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  barValue: { color: Palette.textMuted, fontSize: 9, marginBottom: 4 },
  barTrack: {
    height: 118,
    width: '65%',
    maxWidth: 26,
    backgroundColor: Palette.surfaceMuted,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: { width: '100%', borderRadius: 6 },
  barLabel: { color: Palette.textDim, fontSize: 9, marginTop: 6, fontWeight: '600' },
  barLabelActive: { color: Palette.primary },
  emptyInline: { color: Palette.textMuted, fontSize: 13, marginTop: Space.md },
  categoryItem: { marginTop: Space.lg },
  categoryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  categoryNameRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm + 2 },
  categoryIcon: { width: 34, height: 34, borderRadius: Radii.sm, alignItems: 'center', justifyContent: 'center' },
  categoryName: { color: Palette.text, fontSize: 13, fontWeight: '600' },
  categoryCount: { color: Palette.textDim, fontSize: 10 },
  categoryRight: { alignItems: 'flex-end' },
  categoryAmount: { color: Palette.text, fontSize: 13, fontWeight: '700' },
  percentage: { color: Palette.textMuted, fontSize: 10, marginTop: 2 },
  progressTrack: { height: 7, backgroundColor: Palette.surfaceHighlight, borderRadius: Radii.pill, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: Radii.pill },
  insightsHeading: { color: Palette.text, fontSize: 17, fontWeight: '700', marginHorizontal: Space.xl, marginBottom: Space.md },
  insightCard: {
    flexDirection: 'row',
    backgroundColor: Palette.surface,
    marginHorizontal: Space.xl,
    marginBottom: Space.md,
    padding: Space.lg,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Space.md,
  },
  insightIcon: { width: 44, height: 44, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
  insightContent: { flex: 1 },
  insightTitle: { color: Palette.text, fontSize: 13, fontWeight: '700' },
  insightDesc: { color: Palette.textMuted, fontSize: 12, lineHeight: 17, marginTop: 3 },
  insightAmount: { color: Palette.primary, fontSize: 15, fontWeight: '700', marginTop: 5 },
});
