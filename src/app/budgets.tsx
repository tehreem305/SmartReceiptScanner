import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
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
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Palette, Radii, Space } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';
import { useExpenses } from '@/context/ExpenseContext';
import { Budget } from '@/types/receipt';
import { computeBudgetProgress } from '@/utils/analytics';
import { formatCurrency, formatMonthLabel, getCurrentMonthISO, parseNumericInput } from '@/utils/format';
import { validateBudgetAmount } from '@/utils/validation';

export default function BudgetsScreen() {
  const router = useRouter();
  const { user, isConfigured, defaultCurrency } = useAuth();
  const { budgets, receipts, categories, loading, refreshing, error, refreshAll, upsertBudget, removeBudget } = useExpenses();

  const currentMonth = getCurrentMonthISO();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [thresholdInput, setThresholdInput] = useState('80');
  const [saving, setSaving] = useState(false);

  const progressList = useMemo(
    () => computeBudgetProgress(budgets, receipts),
    [budgets, receipts]
  );

  const budgetAlerts = useMemo(() => {
    const exceeded = progressList.filter((p) => p.status === 'exceeded').length;
    const warning = progressList.filter((p) => p.status === 'warning').length;
    return { exceeded, warning };
  }, [progressList]);

  const openCreateModal = () => {
    if (!isConfigured || !user) {
      Alert.alert(
        'Sign In Required',
        'Connect Supabase and sign in to create real budgets.',
        [{ text: 'OK' }, { text: 'Settings', onPress: () => router.push('/settings') }]
      );
      return;
    }
    setEditingBudget(null);
    setSelectedCategoryId(null);
    setAmountInput('');
    setThresholdInput('80');
    setModalVisible(true);
  };

  const openEditModal = (budget: Budget) => {
    setEditingBudget(budget);
    setSelectedCategoryId(budget.category_id);
    setAmountInput(String(budget.amount));
    setThresholdInput(String(budget.alert_threshold_percent));
    setModalVisible(true);
  };

  const handleSave = async () => {
    const errMsg = validateBudgetAmount(amountInput);
    if (errMsg) {
      Alert.alert('Invalid Amount', errMsg);
      return;
    }
    const amount = parseNumericInput(amountInput)!;
    const threshold = Math.min(100, Math.max(1, Math.round(Number(thresholdInput) || 80)));

    setSaving(true);
    try {
      await upsertBudget({
        id: editingBudget?.id,
        categoryId: selectedCategoryId,
        month: editingBudget?.month ?? currentMonth,
        amount,
        currency: defaultCurrency,
        alertThresholdPercent: threshold,
      });
      setModalVisible(false);
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to save budget.';
      const friendly = raw.includes('idx_budgets_user_month_category') || raw.toLowerCase().includes('duplicate key')
        ? 'A budget for this scope and month already exists. Edit the existing budget instead.'
        : raw;
      Alert.alert('Budget Save Failed', friendly);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (budget: Budget) => {
    Alert.alert(
      'Delete Budget',
      `Delete the ${budget.category?.name ?? 'Overall Monthly'} budget for ${formatMonthLabel(budget.month)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeBudget(budget.id);
            } catch (err) {
              Alert.alert('Delete Failed', err instanceof Error ? err.message : 'Unable to delete budget.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="Budgets"
        subtitle={formatMonthLabel(currentMonth)}
        showBack
        rightElement={
          <TouchableOpacity style={styles.addBtn} onPress={openCreateModal} accessibilityLabel="Add budget">
            <Ionicons name="add" size={22} color={Palette.primary} />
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

        {progressList.length > 0 && (budgetAlerts.exceeded > 0 || budgetAlerts.warning > 0) ? (
          <View
            style={[
              styles.alertSummary,
              {
                backgroundColor:
                  budgetAlerts.exceeded > 0 ? Palette.dangerSoft : Palette.warningSoft,
                borderColor: budgetAlerts.exceeded > 0 ? '#5C2D36' : '#5B4523',
              },
            ]}
          >
            <Ionicons
              name={budgetAlerts.exceeded > 0 ? 'alert-circle' : 'warning'}
              size={18}
              color={budgetAlerts.exceeded > 0 ? Palette.danger : Palette.warning}
            />
            <Text
              style={[
                styles.alertSummaryText,
                { color: budgetAlerts.exceeded > 0 ? '#FCA5A5' : '#FDE68A' },
              ]}
            >
              {budgetAlerts.exceeded > 0
                ? `${budgetAlerts.exceeded} budget${budgetAlerts.exceeded === 1 ? '' : 's'} exceeded`
                : ''}
              {budgetAlerts.exceeded > 0 && budgetAlerts.warning > 0 ? ' • ' : ''}
              {budgetAlerts.warning > 0
                ? `${budgetAlerts.warning} approaching limit`
                : ''}
            </Text>
          </View>
        ) : null}

        {loading ? (
          <LoadingState label="Loading budgets..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void refreshAll()} />
        ) : progressList.length === 0 ? (
          <EmptyState
            icon="pie-chart-outline"
            title="No budgets configured"
            message="Set an overall monthly budget or category limits to receive warnings before you overspend."
            actionLabel="Create Budget"
            onAction={openCreateModal}
          />
        ) : (
          progressList.map((item) => {
            const color =
              item.status === 'exceeded'
                ? Palette.danger
                : item.status === 'warning'
                  ? Palette.warning
                  : Palette.primary;

            return (
              <View key={item.budget.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>
                      {item.budget.category?.name ?? 'Overall Monthly Budget'}
                    </Text>
                    <Text style={styles.month}>{formatMonthLabel(item.budget.month)}</Text>
                  </View>
                  <View style={styles.actions}>
                    <TouchableOpacity onPress={() => openEditModal(item.budget)} hitSlop={8}>
                      <Ionicons name="create-outline" size={18} color={Palette.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(item.budget)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={18} color={Palette.danger} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.amountRow}>
                  <Text style={styles.spent}>
                    {formatCurrency(item.spent, item.budget.currency)}{' '}
                    <Text style={styles.of}>
                      of {formatCurrency(item.budget.amount, item.budget.currency)}
                    </Text>
                  </Text>
                  <Text style={[styles.percent, { color }]}>{item.percentUsed.toFixed(0)}%</Text>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(100, item.percentUsed)}%`, backgroundColor: color },
                    ]}
                  />
                </View>

                <View style={styles.statusRow}>
                  <Ionicons
                    name={
                      item.status === 'exceeded'
                        ? 'alert-circle'
                        : item.status === 'warning'
                          ? 'warning'
                          : 'checkmark-circle'
                    }
                    size={15}
                    color={color}
                  />
                  <Text style={[styles.statusText, { color }]}>
                    {item.status === 'exceeded'
                      ? `Exceeded by ${formatCurrency(Math.abs(item.remaining), item.budget.currency)}`
                      : item.status === 'warning'
                        ? `Alert: ${formatCurrency(item.remaining, item.budget.currency)} left (${item.budget.alert_threshold_percent}% threshold reached)`
                        : `${formatCurrency(item.remaining, item.budget.currency)} remaining`}
                  </Text>
                </View>

                {item.hasMixedCurrencies ? (
                  <Text style={styles.mixedCurrencyNote}>
                    Note: Some receipts in this month use a different currency than {item.budget.currency}.
                  </Text>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Create / Edit Modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>
              {editingBudget ? 'Edit Budget' : 'New Monthly Budget'}
            </Text>

            <Text style={styles.label}>SCOPE</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              <TouchableOpacity
                style={[styles.chip, selectedCategoryId === null && styles.chipActive]}
                onPress={() => setSelectedCategoryId(null)}
              >
                <Text style={[styles.chipText, selectedCategoryId === null && styles.chipTextActive]}>
                  Overall Monthly
                </Text>
              </TouchableOpacity>
              {categories.map((cat) => {
                const active = selectedCategoryId === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.chip, active && { borderColor: cat.color, backgroundColor: `${cat.color}28` }]}
                    onPress={() => setSelectedCategoryId(cat.id)}
                  >
                    <Text style={[styles.chipText, active && { color: cat.color }]}>{cat.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>BUDGET LIMIT ({defaultCurrency})</Text>
            <TextInput
              style={styles.input}
              value={amountInput}
              onChangeText={setAmountInput}
              keyboardType="decimal-pad"
              placeholder="e.g. 50000"
              placeholderTextColor={Palette.textDim}
            />

            <Text style={styles.label}>WARNING ALERT THRESHOLD (%)</Text>
            <TextInput
              style={styles.input}
              value={thresholdInput}
              onChangeText={setThresholdInput}
              keyboardType="number-pad"
              placeholder="80"
              placeholderTextColor={Palette.textDim}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setModalVisible(false)}
                disabled={saving}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSave}
                onPress={() => void handleSave()}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color={Palette.primaryText} />
                ) : (
                  <Text style={styles.modalSaveText}>Save Budget</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Palette.bg },
  scrollContent: { paddingBottom: Space.xxxl },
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
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    marginHorizontal: Space.xl,
    marginBottom: Space.md,
    padding: Space.lg,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { color: Palette.text, fontSize: 15, fontWeight: '700' },
  month: { color: Palette.textMuted, fontSize: 11, marginTop: 2 },
  actions: { flexDirection: 'row', gap: Space.md },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: Space.md,
    marginBottom: Space.sm,
  },
  spent: { color: Palette.text, fontSize: 15, fontWeight: '700' },
  of: { color: Palette.textMuted, fontSize: 12, fontWeight: '500' },
  percent: { fontSize: 13, fontWeight: '700' },
  progressTrack: {
    height: 8,
    backgroundColor: Palette.surfaceHighlight,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: Radii.pill },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Space.sm + 2 },
  statusText: { fontSize: 11, fontWeight: '600', flex: 1 },
  alertSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    marginHorizontal: Space.xl,
    marginBottom: Space.md,
    padding: Space.md,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  alertSummaryText: { fontSize: 12, fontWeight: '700', flex: 1 },
  mixedCurrencyNote: { color: Palette.warning, fontSize: 10, marginTop: Space.xs + 2 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Palette.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    padding: Space.xl,
    paddingBottom: Space.xxxl,
    borderTopWidth: 1,
    borderColor: Palette.borderStrong,
  },
  modalTitle: { color: Palette.text, fontSize: 19, fontWeight: '700', marginBottom: Space.sm },
  label: {
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: Space.md,
    marginBottom: 6,
  },
  chipRow: { flexDirection: 'row', marginBottom: 4 },
  chip: {
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
    marginRight: Space.sm,
  },
  chipActive: { backgroundColor: Palette.primarySoft, borderColor: Palette.primary },
  chipText: { color: Palette.textMuted, fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: Palette.primary },
  input: {
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.sm + 2,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: Space.md,
    height: 46,
    color: Palette.text,
    fontSize: 14,
  },
  modalButtons: { flexDirection: 'row', gap: Space.md, marginTop: Space.xl },
  modalCancel: {
    flex: 1,
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.md,
    paddingVertical: Space.md + 2,
    alignItems: 'center',
  },
  modalCancelText: { color: Palette.textMuted, fontSize: 14, fontWeight: '600' },
  modalSave: {
    flex: 1,
    backgroundColor: Palette.primary,
    borderRadius: Radii.md,
    paddingVertical: Space.md + 2,
    alignItems: 'center',
  },
  modalSaveText: { color: Palette.primaryText, fontSize: 14, fontWeight: '700' },
});
