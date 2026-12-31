import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import BottomNav from '@/components/BottomNav';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Palette, Radii, Space } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';
import { useExpenses } from '@/context/ExpenseContext';
import { SortOption } from '@/types/receipt';
import { formatCurrency, formatDisplayDate } from '@/utils/format';

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'date_desc', label: 'Newest' },
  { key: 'date_asc', label: 'Oldest' },
  { key: 'amount_desc', label: 'Highest' },
  { key: 'amount_asc', label: 'Lowest' },
  { key: 'merchant_asc', label: 'A–Z' },
];

export default function HistoryScreen() {
  const router = useRouter();
  const { user, isConfigured, defaultCurrency } = useAuth();
  const { receipts, categories, loading, refreshing, error, refreshAll } = useExpenses();

  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = receipts.filter((r) => {
      if (selectedCategoryId && r.category_id !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        r.merchant_name.toLowerCase().includes(q) ||
        (r.notes ?? '').toLowerCase().includes(q) ||
        (r.category?.name ?? '').toLowerCase().includes(q) ||
        (r.receipt_number ?? '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'date_asc':
          return a.purchase_date.localeCompare(b.purchase_date);
        case 'amount_desc':
          return Number(b.total_amount) - Number(a.total_amount);
        case 'amount_asc':
          return Number(a.total_amount) - Number(b.total_amount);
        case 'merchant_asc':
          return a.merchant_name.localeCompare(b.merchant_name);
        case 'date_desc':
        default:
          return b.purchase_date.localeCompare(a.purchase_date);
      }
    });
  }, [receipts, search, selectedCategoryId, sortBy]);

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0),
    [filtered]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="Expense History"
        subtitle={`${filtered.length} receipt${filtered.length === 1 ? '' : 's'}`}
        rightElement={
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push('/review')}
            accessibilityLabel="Add expense manually"
          >
            <Ionicons name="add" size={20} color={Palette.primary} />
          </TouchableOpacity>
        }
      />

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
        <BackendStatusBanner compact />

        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>
            {selectedCategoryId || search.trim() ? 'FILTERED TOTAL' : 'TOTAL RECORDED EXPENSES'}
          </Text>
          <Text style={styles.totalAmount}>
            {formatCurrency(filteredTotal, defaultCurrency)}
          </Text>
          <View style={styles.summaryFooter}>
            <View>
              <Text style={styles.smallLabel}>SHOWING</Text>
              <Text style={styles.smallValue}>{filtered.length}</Text>
            </View>
            <View>
              <Text style={styles.smallLabel}>ALL RECEIPTS</Text>
              <Text style={styles.smallValue}>{receipts.length}</Text>
            </View>
            <View>
              <Text style={styles.smallLabel}>CATEGORIES</Text>
              <Text style={styles.smallValue}>{categories.length}</Text>
            </View>
          </View>
        </View>

        {/* Search Box */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={Palette.primary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search merchant, category, receipt #..."
            placeholderTextColor={Palette.textDim}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={Palette.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Category Filter Chips */}
        {categories.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipContainer}
          >
            <TouchableOpacity
              style={[styles.chip, selectedCategoryId === null && styles.chipActive]}
              onPress={() => setSelectedCategoryId(null)}
            >
              <Text style={[styles.chipText, selectedCategoryId === null && styles.chipTextActive]}>
                All
              </Text>
            </TouchableOpacity>
            {categories.map((cat) => {
              const active = selectedCategoryId === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.chip,
                    active && { backgroundColor: `${cat.color}28`, borderColor: cat.color },
                  ]}
                  onPress={() => setSelectedCategoryId(active ? null : cat.id)}
                >
                  <Ionicons
                    name={cat.icon as keyof typeof Ionicons.glyphMap}
                    size={13}
                    color={active ? cat.color : Palette.textMuted}
                  />
                  <Text style={[styles.chipText, active && { color: cat.color }]}>{cat.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

        {/* Sort Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortContainer}
        >
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.sortChip, active && styles.sortChipActive]}
                onPress={() => setSortBy(opt.key)}
              >
                <Text style={[styles.sortText, active && styles.sortTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Receipt List */}
        {loading ? (
          <LoadingState label="Loading expense history..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void refreshAll()} />
        ) : filtered.length > 0 ? (
          filtered.map((item) => {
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
                  <Text style={styles.expenseDate}>{formatDisplayDate(item.purchase_date)}</Text>
                  {item.category?.name ? (
                    <Text style={[styles.categoryTag, { color: catColor }]}>
                      {item.category.name}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.amountCol}>
                  <Text style={styles.amount}>
                    {formatCurrency(item.total_amount, item.currency)}
                  </Text>
                  {item.items && item.items.length > 0 ? (
                    <Text style={styles.itemsCount}>
                      {item.items.length} item{item.items.length === 1 ? '' : 's'}
                    </Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <EmptyState
            icon={search || selectedCategoryId ? 'search-outline' : 'receipt-outline'}
            title={search || selectedCategoryId ? 'No matching receipts' : 'No recorded receipts'}
            message={
              search || selectedCategoryId
                ? 'Try clearing your search or selecting a different category filter.'
                : isConfigured && user
                  ? 'Scan a receipt or enter one manually to start building your history.'
                  : 'Connect Supabase and sign in to view your real expense history.'
            }
            actionLabel={search || selectedCategoryId ? 'Clear Filters' : 'Scan Receipt'}
            onAction={() => {
              if (search || selectedCategoryId) {
                setSearch('');
                setSelectedCategoryId(null);
              } else {
                router.push('/scanner');
              }
            }}
          />
        )}
      </ScrollView>

      <BottomNav active="history" />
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
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    backgroundColor: Palette.primaryDeep,
    marginHorizontal: Space.xl,
    padding: Space.xl,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: '#258782',
    marginBottom: Space.lg,
  },
  summaryLabel: {
    color: Palette.primaryMuted,
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
  totalAmount: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    marginTop: 6,
  },
  summaryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
    marginTop: Space.lg,
    paddingTop: Space.md,
  },
  smallLabel: {
    color: Palette.primaryMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  smallValue: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 3,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surface,
    marginHorizontal: Space.xl,
    paddingHorizontal: Space.md + 2,
    height: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Space.sm,
    marginBottom: Space.md,
  },
  searchInput: {
    flex: 1,
    color: Palette.text,
    fontSize: 13,
  },
  chipContainer: {
    paddingHorizontal: Space.xl,
    gap: Space.sm,
    marginBottom: Space.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm - 1,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipActive: {
    backgroundColor: Palette.primarySoft,
    borderColor: Palette.primary,
  },
  chipText: {
    color: Palette.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Palette.primary,
  },
  sortContainer: {
    paddingHorizontal: Space.xl,
    gap: Space.xs + 2,
    marginBottom: Space.md,
  },
  sortChip: {
    paddingHorizontal: Space.md,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceMuted,
  },
  sortChipActive: {
    backgroundColor: Palette.surfaceHighlight,
  },
  sortText: {
    color: Palette.textDim,
    fontSize: 11,
    fontWeight: '600',
  },
  sortTextActive: {
    color: Palette.primary,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseInfo: {
    flex: 1,
  },
  expenseName: {
    color: Palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  expenseDate: {
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  categoryTag: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },
  amountCol: {
    alignItems: 'flex-end',
  },
  amount: {
    color: Palette.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  itemsCount: {
    color: Palette.textDim,
    fontSize: 10,
    marginTop: 3,
  },
});
