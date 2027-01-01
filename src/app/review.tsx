import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Palette, Radii, Space } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';
import { useExpenses } from '@/context/ExpenseContext';
import { consumeScanSession } from '@/services/scanSession';
import { CurrencyCode, ReceiptItem, SUPPORTED_CURRENCIES } from '@/types/receipt';
import { createClientRequestId, getCurrencySymbol, getTodayISODate } from '@/utils/format';
import { validateReceiptDraft } from '@/utils/validation';

export default function ReviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ editId?: string }>();
  const { user, isConfigured, defaultCurrency } = useAuth();
  const { receipts, categories, addReceipt, editReceipt, submitting } = useExpenses();

  const existingReceipt = useMemo(
    () => (params.editId ? receipts.find((r) => r.id === params.editId) ?? null : null),
    [params.editId, receipts]
  );

  const [scanPayload] = useState(() =>
    existingReceipt ? null : consumeScanSession()
  );
  const ocr = scanPayload?.ocrResult ?? null;

  const isEditing = Boolean(existingReceipt);
  const requestIdRef = useRef<string>(createClientRequestId());

  const [showRawText, setShowRawText] = useState(false);
  const [imageUri] = useState<string | null>(scanPayload?.imageUri ?? null);
  const [merchantName, setMerchantName] = useState(
    existingReceipt?.merchant_name ?? ocr?.merchantName ?? ''
  );
  const [receiptNumber, setReceiptNumber] = useState(
    existingReceipt?.receipt_number ?? ocr?.receiptNumber ?? ''
  );
  const [purchaseDate, setPurchaseDate] = useState(
    existingReceipt?.purchase_date ?? ocr?.purchaseDate ?? getTodayISODate()
  );
  const [currency, setCurrency] = useState<CurrencyCode>(
    existingReceipt?.currency ?? ocr?.currency ?? defaultCurrency
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    existingReceipt?.category_id ?? null
  );
  const [subtotal, setSubtotal] = useState(
    existingReceipt?.subtotal !== null && existingReceipt?.subtotal !== undefined
      ? String(existingReceipt.subtotal)
      : ocr?.subtotal !== null && ocr?.subtotal !== undefined
        ? String(ocr.subtotal)
        : ''
  );
  const [tax, setTax] = useState(
    existingReceipt?.tax !== null && existingReceipt?.tax !== undefined
      ? String(existingReceipt.tax)
      : ocr?.tax !== null && ocr?.tax !== undefined
        ? String(ocr.tax)
        : ''
  );
  const [totalAmount, setTotalAmount] = useState(
    existingReceipt
      ? String(existingReceipt.total_amount)
      : ocr?.totalAmount !== null && ocr?.totalAmount !== undefined
        ? String(ocr.totalAmount)
        : ''
  );
  const [notes, setNotes] = useState(
    existingReceipt?.notes ??
      (ocr?.discount && ocr.discount > 0
        ? `Discount: ${getCurrencySymbol(ocr.currency ?? defaultCurrency)} ${ocr.discount.toFixed(2)}`
        : '')
  );
  const [items, setItems] = useState<ReceiptItem[]>(
    existingReceipt?.items ?? ocr?.items ?? []
  );
  const [itemQtyDrafts, setItemQtyDrafts] = useState<string[]>(() =>
    (existingReceipt?.items ?? ocr?.items ?? []).map((it) => String(it.quantity ?? 1))
  );
  const [itemPriceDrafts, setItemPriceDrafts] = useState<string[]>(() =>
    (existingReceipt?.items ?? ocr?.items ?? []).map((it) => String(it.total_price ?? 0))
  );
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validationPreview = useMemo(
    () =>
      validateReceiptDraft({
        merchant_name: merchantName,
        receipt_number: receiptNumber,
        purchase_date: purchaseDate,
        currency,
        category_id: categoryId,
        subtotal,
        tax,
        total_amount: totalAmount,
        notes,
        items,
      }),
    [merchantName, receiptNumber, purchaseDate, currency, categoryId, subtotal, tax, totalAmount, notes, items]
  );

  const handleAddItem = () => {
    const trimmed = newItemName.trim();
    const qty = Number(newItemQty) || 1;
    const price = Number(newItemPrice.replace(/,/g, '')) || 0;
    if (!trimmed) {
      Alert.alert('Item Name Required', 'Enter a name for the line item.');
      return;
    }
    if (price < 0 || qty <= 0) {
      Alert.alert('Invalid Item Values', 'Quantity must be positive and price cannot be negative.');
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        name: trimmed,
        quantity: qty,
        unit_price: price,
        total_price: Number((qty * price).toFixed(2)),
      },
    ]);
    setItemQtyDrafts((prev) => [...prev, String(qty)]);
    setItemPriceDrafts((prev) => [...prev, String(Number((qty * price).toFixed(2)))]);
    setNewItemName('');
    setNewItemQty('1');
    setNewItemPrice('');
  };

  const handleUpdateItemName = (index: number, value: string) => {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, name: value } : it)));
  };

  const handleUpdateItemQty = (index: number, value: string) => {
    setItemQtyDrafts((prev) => prev.map((v, i) => (i === index ? value : v)));
    const parsed = Number(value.replace(/,/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setItems((prev) =>
      prev.map((it, i) =>
        i === index
          ? {
              ...it,
              quantity: parsed,
              unit_price: Number((it.total_price / parsed).toFixed(2)),
            }
          : it
      )
    );
  };

  const handleUpdateItemPrice = (index: number, value: string) => {
    setItemPriceDrafts((prev) => prev.map((v, i) => (i === index ? value : v)));
    const parsed = Number(value.replace(/,/g, ''));
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setItems((prev) =>
      prev.map((it, i) =>
        i === index
          ? {
              ...it,
              total_price: parsed,
              unit_price: it.quantity > 0 ? Number((parsed / it.quantity).toFixed(2)) : parsed,
            }
          : it
      )
    );
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
    setItemQtyDrafts((prev) => prev.filter((_, i) => i !== index));
    setItemPriceDrafts((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!isConfigured) {
      Alert.alert(
        'Supabase Not Connected',
        'Please configure your Supabase Project URL and publishable key in `.env` before saving receipts.'
      );
      return;
    }
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to save receipts securely.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/auth') },
      ]);
      return;
    }

    const draft = {
      merchant_name: merchantName,
      receipt_number: receiptNumber,
      purchase_date: purchaseDate,
      currency,
      category_id: categoryId,
      subtotal,
      tax,
      total_amount: totalAmount,
      notes,
      items,
      image_uri: imageUri,
      raw_ocr_text: ocr?.rawText ?? existingReceipt?.raw_ocr_text ?? null,
      ocr_confidence: ocr?.confidence ?? existingReceipt?.ocr_confidence ?? null,
      ocr_engine: ocr?.engine ?? existingReceipt?.ocr_engine ?? null,
    };

    const result = validateReceiptDraft(draft);
    if (!result.valid) {
      setFieldErrors(result.errors);
      const firstError = Object.values(result.errors)[0];
      Alert.alert('Check Receipt Details', firstError);
      return;
    }
    setFieldErrors({});

    try {
      if (isEditing && existingReceipt) {
        await editReceipt(existingReceipt.id, draft);
        Alert.alert('Receipt Updated', 'Your changes have been saved.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        const saved = await addReceipt(draft, requestIdRef.current);
        requestIdRef.current = createClientRequestId();
        Alert.alert('Receipt Saved', `${saved.merchant_name} has been saved to Supabase.`, [
          {
            text: 'View History',
            onPress: () => router.replace('/history'),
          },
        ]);
      }
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err instanceof Error ? err.message : 'Unable to save receipt. Please try again.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title={isEditing ? 'Edit Receipt' : ocr ? 'Review Scanned Receipt' : 'Add Receipt'}
        subtitle={ocr ? `Extracted by ${ocr.engine}` : 'Verify details before saving'}
        showBack
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Scanned Image Preview */}
          {imageUri ? (
            <View style={styles.card}>
              <View style={styles.previewHeader}>
                <Text style={styles.cardHeading}>Captured Receipt Image</Text>
                {ocr ? (
                  <View style={styles.ocrBadge}>
                    <Ionicons name="scan-outline" size={12} color={Palette.primary} />
                    <Text style={styles.ocrBadgeText}>OCR Extracted</Text>
                  </View>
                ) : null}
              </View>
              <Image source={{ uri: imageUri }} style={styles.receiptPreview} contentFit="contain" />

              {ocr?.rawText ? (
                <>
                  <TouchableOpacity
                    style={styles.rawToggle}
                    onPress={() => setShowRawText((v) => !v)}
                  >
                    <Ionicons
                      name={showRawText ? 'chevron-up' : 'document-text-outline'}
                      size={16}
                      color={Palette.primary}
                    />
                    <Text style={styles.rawToggleText}>
                      {showRawText ? 'Hide Extracted Text' : 'View Extracted OCR Text'}
                    </Text>
                  </TouchableOpacity>

                  {showRawText ? (
                    <View style={styles.rawTextBox}>
                      <Text style={styles.rawText}>{ocr.rawText}</Text>
                    </View>
                  ) : null}
                </>
              ) : null}
            </View>
          ) : null}

          {/* OCR Extraction Warnings */}
          {ocr && ocr.warnings.length > 0 ? (
            <View style={styles.warningBox}>
              <Ionicons name="scan-outline" size={18} color={Palette.warning} />
              <View style={{ flex: 1 }}>
                {ocr.warnings.map((w) => (
                  <Text key={w} style={styles.warningText}>
                    • {w}
                  </Text>
                ))}
              </View>
            </View>
          ) : null}

          {/* Validation Warnings */}
          {validationPreview.warnings.length > 0 && (totalAmount.trim() || items.length > 0) ? (
            <View style={styles.warningBox}>
              <Ionicons name="alert-circle-outline" size={18} color={Palette.warning} />
              <View style={{ flex: 1 }}>
                {validationPreview.warnings.map((w) => (
                  <Text key={w} style={styles.warningText}>
                    {w}
                  </Text>
                ))}
              </View>
            </View>
          ) : null}

          {/* Core Details Form */}
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Receipt Information</Text>

            <Text style={styles.label}>MERCHANT / STORE NAME *</Text>
            <TextInput
              style={[styles.input, fieldErrors.merchant_name && styles.inputError]}
              value={merchantName}
              onChangeText={setMerchantName}
              placeholder="e.g. Metro Cash & Carry"
              placeholderTextColor={Palette.textDim}
            />
            {fieldErrors.merchant_name ? (
              <Text style={styles.errorText}>{fieldErrors.merchant_name}</Text>
            ) : null}

            <View style={styles.row}>
              <View style={styles.halfCol}>
                <Text style={styles.label}>PURCHASE DATE *</Text>
                <TextInput
                  style={[styles.input, fieldErrors.purchase_date && styles.inputError]}
                  value={purchaseDate}
                  onChangeText={setPurchaseDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={Palette.textDim}
                />
                {fieldErrors.purchase_date ? (
                  <Text style={styles.errorText}>{fieldErrors.purchase_date}</Text>
                ) : null}
              </View>
              <View style={styles.halfCol}>
                <Text style={styles.label}>RECEIPT #</Text>
                <TextInput
                  style={styles.input}
                  value={receiptNumber}
                  onChangeText={setReceiptNumber}
                  placeholder="Optional"
                  placeholderTextColor={Palette.textDim}
                />
              </View>
            </View>

            <Text style={styles.label}>CURRENCY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {SUPPORTED_CURRENCIES.map((c) => {
                const active = currency === c.code;
                return (
                  <TouchableOpacity
                    key={c.code}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setCurrency(c.code)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {c.code}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>CATEGORY</Text>
            {categories.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
                {categories.map((cat) => {
                  const active = categoryId === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.chip,
                        active && { backgroundColor: `${cat.color}28`, borderColor: cat.color },
                      ]}
                      onPress={() => setCategoryId(active ? null : cat.id)}
                    >
                      <Ionicons
                        name={cat.icon as keyof typeof Ionicons.glyphMap}
                        size={14}
                        color={active ? cat.color : Palette.textMuted}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          active && { color: cat.color, fontWeight: '700' },
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : (
              <Text style={styles.helperText}>
                Categories load automatically once Supabase migrations are applied and you sign in.
              </Text>
            )}
          </View>

          {/* Amounts Card */}
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Amounts</Text>

            <View style={styles.row}>
              <View style={styles.halfCol}>
                <Text style={styles.label}>SUBTOTAL</Text>
                <View style={styles.amountInputWrap}>
                  <Text style={styles.currencyPrefix}>{getCurrencySymbol(currency)}</Text>
                  <TextInput
                    style={styles.amountInput}
                    value={subtotal}
                    onChangeText={setSubtotal}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={Palette.textDim}
                  />
                </View>
              </View>
              <View style={styles.halfCol}>
                <Text style={styles.label}>TAX</Text>
                <View style={styles.amountInputWrap}>
                  <Text style={styles.currencyPrefix}>{getCurrencySymbol(currency)}</Text>
                  <TextInput
                    style={styles.amountInput}
                    value={tax}
                    onChangeText={setTax}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={Palette.textDim}
                  />
                </View>
              </View>
            </View>

            <Text style={styles.label}>TOTAL AMOUNT *</Text>
            <View
              style={[
                styles.amountInputWrap,
                styles.totalWrap,
                fieldErrors.total_amount && styles.inputError,
              ]}
            >
              <Text style={styles.currencyPrefix}>{getCurrencySymbol(currency)}</Text>
              <TextInput
                style={[styles.amountInput, styles.totalInput]}
                value={totalAmount}
                onChangeText={setTotalAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={Palette.textDim}
              />
            </View>
            {fieldErrors.total_amount ? (
              <Text style={styles.errorText}>{fieldErrors.total_amount}</Text>
            ) : null}
          </View>

          {/* Editable Line Items Card */}
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Line Items ({items.length})</Text>

            {items.map((item, idx) => (
              <View key={`item-${idx}`} style={styles.itemRowEditable}>
                <TextInput
                  style={[styles.input, styles.itemNameInput]}
                  value={item.name}
                  onChangeText={(val) => handleUpdateItemName(idx, val)}
                  placeholder="Item name"
                  placeholderTextColor={Palette.textDim}
                />
                <TextInput
                  style={[styles.input, styles.itemQtyInput]}
                  value={itemQtyDrafts[idx] ?? String(item.quantity)}
                  onChangeText={(val) => handleUpdateItemQty(idx, val)}
                  keyboardType="decimal-pad"
                  placeholder="Qty"
                  placeholderTextColor={Palette.textDim}
                />
                <TextInput
                  style={[styles.input, styles.itemPriceInput]}
                  value={itemPriceDrafts[idx] ?? String(item.total_price)}
                  onChangeText={(val) => handleUpdateItemPrice(idx, val)}
                  keyboardType="decimal-pad"
                  placeholder="Price"
                  placeholderTextColor={Palette.textDim}
                />
                <TouchableOpacity onPress={() => handleRemoveItem(idx)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={18} color={Palette.danger} />
                </TouchableOpacity>
              </View>
            ))}

            <TextInput
              style={[styles.input, { marginTop: Space.md }]}
              value={newItemName}
              onChangeText={setNewItemName}
              placeholder="Add item name (e.g. Whole Milk)"
              placeholderTextColor={Palette.textDim}
            />
            <View style={[styles.row, { marginTop: Space.sm }]}>
              <TextInput
                style={[styles.input, { width: 78 }]}
                value={newItemQty}
                onChangeText={setNewItemQty}
                keyboardType="decimal-pad"
                placeholder="Qty"
                placeholderTextColor={Palette.textDim}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={newItemPrice}
                onChangeText={setNewItemPrice}
                keyboardType="decimal-pad"
                placeholder="Unit price"
                placeholderTextColor={Palette.textDim}
              />
              <TouchableOpacity style={styles.addItemBtn} onPress={handleAddItem}>
                <Ionicons name="add" size={20} color={Palette.primaryText} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Notes */}
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Notes</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional notes (payment method, warranty, etc.)"
              placeholderTextColor={Palette.textDim}
              multiline
              textAlignVertical="top"
            />
          </View>

          {/* Action Buttons */}
          <TouchableOpacity
            style={[styles.saveButton, submitting && styles.disabledButton]}
            disabled={submitting}
            onPress={() => void handleSave()}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator color={Palette.primaryText} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={Palette.primaryText} />
                <Text style={styles.saveText}>
                  {isEditing ? 'Save Changes' : 'Confirm & Save Receipt'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={submitting}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Palette.bg },
  scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.xxxl },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Space.sm,
  },
  ocrBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.primarySoft,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  ocrBadgeText: { color: Palette.primary, fontSize: 10, fontWeight: '700' },
  receiptPreview: {
    width: '100%',
    height: 220,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceMuted,
  },
  rawToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Space.md,
    paddingVertical: Space.sm,
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.sm,
  },
  rawToggleText: { color: Palette.primary, fontSize: 12, fontWeight: '700' },
  rawTextBox: {
    marginTop: Space.sm,
    backgroundColor: Palette.bgDeep,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm,
    padding: Space.md,
  },
  rawText: { color: Palette.textSecondary, fontSize: 11, lineHeight: 16 },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.sm,
    backgroundColor: Palette.warningSoft,
    borderWidth: 1,
    borderColor: '#5B4523',
    borderRadius: Radii.md,
    padding: Space.md,
    marginBottom: Space.md,
  },
  warningText: { color: '#FDE68A', fontSize: 12, lineHeight: 17 },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.lg,
    marginBottom: Space.lg,
  },
  cardHeading: { color: Palette.text, fontSize: 15, fontWeight: '700', marginBottom: Space.xs },
  label: {
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: Space.md,
    marginBottom: Space.xs + 2,
  },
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
  notesInput: { height: 84, paddingTop: Space.md },
  inputError: { borderColor: Palette.danger },
  errorText: { color: Palette.danger, fontSize: 11, marginTop: 4 },
  helperText: { color: Palette.textDim, fontSize: 12, marginTop: Space.xs },
  row: { flexDirection: 'row', gap: Space.md },
  halfCol: { flex: 1 },
  chipRow: { flexDirection: 'row', marginTop: 2 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.sm + 2,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: Space.md,
    height: 46,
  },
  totalWrap: { height: 52, borderColor: '#2E6C6C' },
  currencyPrefix: { color: Palette.primary, fontWeight: '700', marginRight: Space.sm, fontSize: 14 },
  amountInput: { flex: 1, color: Palette.text, fontSize: 14 },
  totalInput: { fontSize: 18, fontWeight: '700' },
  itemRowEditable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    marginTop: Space.sm,
  },
  itemNameInput: { flex: 1, height: 42, fontSize: 13 },
  itemQtyInput: { width: 52, height: 42, fontSize: 13, textAlign: 'center', paddingHorizontal: 6 },
  itemPriceInput: { width: 82, height: 42, fontSize: 13 },
  addItemBtn: {
    width: 46,
    height: 46,
    borderRadius: Radii.sm + 2,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    backgroundColor: Palette.primary,
    paddingVertical: Space.lg,
    borderRadius: Radii.md,
  },
  disabledButton: { opacity: 0.65 },
  saveText: { color: Palette.primaryText, fontSize: 15, fontWeight: '700' },
  cancelButton: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingVertical: Space.md + 2,
    borderRadius: Radii.md,
    alignItems: 'center',
    marginTop: Space.md,
  },
  cancelText: { color: Palette.textMuted, fontSize: 14, fontWeight: '600' },
});
