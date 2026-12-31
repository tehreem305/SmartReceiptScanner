import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState } from '@/components/StateViews';
import { Palette, Radii, Space } from '@/constants/design';
import { useExpenses } from '@/context/ExpenseContext';
import { getReceiptSignedUrl } from '@/services/receiptService';
import { formatCurrency, formatDisplayDate } from '@/utils/format';

export default function ExpenseDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { receipts, removeReceipt } = useExpenses();
  const [resolvedImage, setResolvedImage] = useState<{ path: string; url: string | null } | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const receipt = useMemo(
    () => (id ? receipts.find((r) => r.id === id) ?? null : null),
    [id, receipts]
  );

  const imageUrl =
    receipt?.image_path && resolvedImage?.path === receipt.image_path ? resolvedImage.url : null;

  useEffect(() => {
    let active = true;
    const path = receipt?.image_path;
    if (!path) {
      return;
    }
    getReceiptSignedUrl(path)
      .then((url) => {
        if (active) setResolvedImage({ path, url });
      })
      .catch(() => {
        if (active) setResolvedImage({ path, url: null });
      });
    return () => {
      active = false;
    };
  }, [receipt?.image_path]);

  const handleDelete = () => {
    if (!receipt || deleting) return;
    Alert.alert(
      'Delete Receipt',
      `Are you sure you want to permanently delete "${receipt.merchant_name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await removeReceipt(receipt);
              router.replace('/history');
            } catch (err) {
              Alert.alert(
                'Delete Failed',
                err instanceof Error ? err.message : 'Unable to delete receipt.'
              );
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  if (!receipt) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="Expense Details" showBack />
        <EmptyState
          icon="receipt-outline"
          title="Receipt not found"
          message="This receipt may have been deleted or not loaded yet."
          actionLabel="Back to History"
          onAction={() => router.replace('/history')}
        />
      </SafeAreaView>
    );
  }

  const catColor = receipt.category?.color ?? Palette.primary;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="Expense Details"
        subtitle={receipt.merchant_name}
        showBack
        rightElement={
          <TouchableOpacity
            style={styles.editIconBtn}
            onPress={() => router.push({ pathname: '/review', params: { editId: receipt.id } })}
            accessibilityLabel="Edit receipt"
          >
            <Ionicons name="create-outline" size={20} color={Palette.primary} />
          </TouchableOpacity>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Hero Amount Card */}
        <View style={styles.heroCard}>
          <View style={styles.badgeRow}>
            <View style={[styles.catBadge, { backgroundColor: `${catColor}28` }]}>
              <Text style={[styles.catBadgeText, { color: catColor }]}>
                {receipt.category?.name ?? 'Uncategorized'}
              </Text>
            </View>
            {receipt.ocr_engine ? (
              <View style={styles.ocrBadge}>
                <Ionicons name="scan-outline" size={12} color={Palette.primary} />
                <Text style={styles.ocrBadgeText}>{receipt.ocr_engine}</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.merchant}>{receipt.merchant_name}</Text>
          <Text style={styles.amount}>
            {formatCurrency(receipt.total_amount, receipt.currency)}
          </Text>
          <Text style={styles.date}>
            {formatDisplayDate(receipt.purchase_date)} ({receipt.purchase_date})
          </Text>
        </View>

        {/* Image Preview */}
        {imageUrl ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Receipt Image</Text>
            <Image source={{ uri: imageUrl }} style={styles.receiptImage} contentFit="contain" />
          </View>
        ) : null}

        {/* Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Breakdown</Text>
          {receipt.receipt_number ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Receipt Number</Text>
              <Text style={styles.detailValue}>{receipt.receipt_number}</Text>
            </View>
          ) : null}
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Currency</Text>
            <Text style={styles.detailValue}>{receipt.currency}</Text>
          </View>
          {receipt.subtotal !== null ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Subtotal</Text>
              <Text style={styles.detailValue}>
                {formatCurrency(receipt.subtotal, receipt.currency)}
              </Text>
            </View>
          ) : null}
          {receipt.tax !== null ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Tax</Text>
              <Text style={styles.detailValue}>
                {formatCurrency(receipt.tax, receipt.currency)}
              </Text>
            </View>
          ) : null}
          <View style={[styles.detailRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>
              {formatCurrency(receipt.total_amount, receipt.currency)}
            </Text>
          </View>
        </View>

        {/* Line Items */}
        {receipt.items && receipt.items.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Items ({receipt.items.length})</Text>
            {receipt.items.map((item, idx) => (
              <View key={item.id ?? `${item.name}-${idx}`} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemQty}>
                    {item.quantity} × {formatCurrency(item.unit_price, receipt.currency)}
                  </Text>
                </View>
                <Text style={styles.itemPrice}>
                  {formatCurrency(item.total_price, receipt.currency)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Notes */}
        {receipt.notes ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Notes</Text>
            <Text style={styles.notesText}>{receipt.notes}</Text>
          </View>
        ) : null}

        {/* Actions */}
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => router.push({ pathname: '/review', params: { editId: receipt.id } })}
        >
          <Ionicons name="create-outline" size={18} color={Palette.primaryText} />
          <Text style={styles.editButtonText}>Edit Receipt</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDelete}
          disabled={deleting}
        >
          <Ionicons name="trash-outline" size={18} color={Palette.danger} />
          <Text style={styles.deleteButtonText}>
            {deleting ? 'Deleting...' : 'Delete Receipt'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
    paddingBottom: Space.xxxl,
  },
  editIconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    backgroundColor: Palette.primaryDeep,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: '#258782',
    padding: Space.xl,
    marginBottom: Space.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Space.sm,
    marginBottom: Space.md,
  },
  catBadge: {
    paddingHorizontal: Space.md,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  ocrBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(11,18,32,0.35)',
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  ocrBadgeText: {
    color: Palette.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  merchant: {
    color: Palette.primaryMuted,
    fontSize: 16,
    fontWeight: '600',
  },
  amount: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '700',
    marginTop: 6,
  },
  date: {
    color: '#CDEBE5',
    fontSize: 12,
    marginTop: 6,
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.lg,
    marginBottom: Space.lg,
  },
  cardTitle: {
    color: Palette.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: Space.md,
  },
  receiptImage: {
    width: '100%',
    height: 300,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceMuted,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Space.sm,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  detailLabel: {
    color: Palette.textMuted,
    fontSize: 13,
  },
  detailValue: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  totalRow: {
    borderBottomWidth: 0,
    paddingTop: Space.md,
  },
  totalLabel: {
    color: Palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  totalValue: {
    color: Palette.primary,
    fontSize: 17,
    fontWeight: '700',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Space.sm,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  itemName: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  itemQty: {
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  itemPrice: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  notesText: {
    color: Palette.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    backgroundColor: Palette.primary,
    paddingVertical: Space.lg,
    borderRadius: Radii.md,
    marginBottom: Space.md,
  },
  editButtonText: {
    color: Palette.primaryText,
    fontSize: 15,
    fontWeight: '700',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: '#5C2D36',
    paddingVertical: Space.md + 2,
    borderRadius: Radii.md,
  },
  deleteButtonText: {
    color: Palette.danger,
    fontSize: 14,
    fontWeight: '700',
  },
});
