import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireSupabase } from '@/lib/supabase';
import { Receipt, ReceiptDraft, ReceiptItem } from '@/types/receipt';
import { createClientRequestId, parseNumericInput } from '@/utils/format';

const RECEIPT_BUCKET = 'receipts';
const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64ToBytes(base64: string): Uint8Array {
  const cleaned = base64.replace(/^data:[^;]+;base64,/, '').replace(/[\r\n\s]/g, '');
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  const outputLength = Math.floor((cleaned.length * 3) / 4) - padding;
  const bytes = new Uint8Array(Math.max(0, outputLength));

  let byteIndex = 0;
  for (let i = 0; i < cleaned.length; i += 4) {
    const c1 = BASE64_CHARS.indexOf(cleaned[i]);
    const c2 = BASE64_CHARS.indexOf(cleaned[i + 1]);
    const c3 = cleaned[i + 2] === '=' ? -1 : BASE64_CHARS.indexOf(cleaned[i + 2]);
    const c4 = cleaned[i + 3] === '=' ? -1 : BASE64_CHARS.indexOf(cleaned[i + 3]);
    if (c1 < 0 || c2 < 0) break;

    bytes[byteIndex++] = (c1 << 2) | (c2 >> 4);
    if (c3 >= 0 && byteIndex < bytes.length) {
      bytes[byteIndex++] = ((c2 & 15) << 4) | (c3 >> 2);
    }
    if (c4 >= 0 && byteIndex < bytes.length) {
      bytes[byteIndex++] = ((c3 & 3) << 6) | c4;
    }
  }
  return bytes;
}

async function requireAuthenticatedUserId(supabase: SupabaseClient): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user?.id) {
    return data.session.user.id;
  }
  const { data: refreshed, error } = await supabase.auth.refreshSession();
  if (error || !refreshed.session?.user?.id) {
    throw new Error('Your session has expired. Please sign in again.');
  }
  return refreshed.session.user.id;
}

function normalizeReceipt(row: any): Receipt {
  const rawItems: ReceiptItem[] = Array.isArray(row.receipt_items)
    ? row.receipt_items
        .map((item: any) => ({
          id: item.id,
          receipt_id: item.receipt_id,
          name: item.name,
          quantity: Number(item.quantity) || 1,
          unit_price: Number(item.unit_price) || 0,
          total_price: Number(item.total_price) || 0,
          sort_order: Number(item.sort_order) || 0,
        }))
        .sort((a: ReceiptItem, b: ReceiptItem) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    : [];

  return {
    id: row.id,
    user_id: row.user_id,
    category_id: row.category_id ?? null,
    category: row.categories ?? null,
    merchant_name: row.merchant_name,
    receipt_number: row.receipt_number ?? null,
    purchase_date: row.purchase_date,
    currency: row.currency ?? 'PKR',
    subtotal: row.subtotal === null || row.subtotal === undefined ? null : Number(row.subtotal),
    tax: row.tax === null || row.tax === undefined ? null : Number(row.tax),
    total_amount: Number(row.total_amount) || 0,
    image_path: row.image_path ?? null,
    raw_ocr_text: row.raw_ocr_text ?? null,
    ocr_confidence:
      row.ocr_confidence === null || row.ocr_confidence === undefined
        ? null
        : Number(row.ocr_confidence),
    ocr_engine: row.ocr_engine ?? null,
    notes: row.notes ?? null,
    client_request_id: row.client_request_id ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    items: rawItems,
  };
}

export async function fetchReceipts(): Promise<Receipt[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('receipts')
    .select(
      `
      *,
      categories (*),
      receipt_items (*)
    `
    )
    .order('purchase_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(normalizeReceipt);
}

export async function fetchReceiptById(id: string): Promise<Receipt | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('receipts')
    .select(
      `
      *,
      categories (*),
      receipt_items (*)
    `
    )
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? normalizeReceipt(data) : null;
}

export async function createReceipt(params: {
  userId: string;
  draft: ReceiptDraft;
  clientRequestId?: string;
}): Promise<Receipt> {
  const supabase = requireSupabase();
  const activeUserId = await requireAuthenticatedUserId(supabase);
  const { draft } = params;
  const totalAmount = parseNumericInput(draft.total_amount);
  if (totalAmount === null || totalAmount < 0) {
    throw new Error('Invalid total amount.');
  }

  const subtotal = parseNumericInput(draft.subtotal);
  const tax = parseNumericInput(draft.tax);
  const requestId = params.clientRequestId ?? createClientRequestId();

  const { data: inserted, error: insertError } = await supabase
    .from('receipts')
    .insert({
      user_id: activeUserId,
      category_id: draft.category_id,
      merchant_name: draft.merchant_name.trim(),
      receipt_number: draft.receipt_number.trim() || null,
      purchase_date: draft.purchase_date.trim(),
      currency: draft.currency,
      subtotal: subtotal,
      tax: tax,
      total_amount: totalAmount,
      image_path: draft.image_path ?? null,
      raw_ocr_text: draft.raw_ocr_text ?? null,
      ocr_confidence: draft.ocr_confidence ?? null,
      ocr_engine: draft.ocr_engine ?? null,
      notes: draft.notes.trim() || null,
      client_request_id: requestId,
    })
    .select('*')
    .single();

  if (insertError) throw new Error(insertError.message);

  if (draft.items.length > 0) {
    const itemRows = draft.items
      .filter((item) => item.name.trim().length > 0)
      .map((item, idx) => ({
        receipt_id: inserted.id,
        name: item.name.trim(),
        quantity: item.quantity > 0 ? item.quantity : 1,
        unit_price: Math.max(0, Number(item.unit_price) || 0),
        total_price: Math.max(0, Number(item.total_price) || 0),
        sort_order: idx,
      }));

    if (itemRows.length > 0) {
      const { error: itemsError } = await supabase.from('receipt_items').insert(itemRows);
      if (itemsError) {
        // Attempt rollback of parent receipt to avoid partial saves
        await supabase.from('receipts').delete().eq('id', inserted.id);
        throw new Error(`Failed to save line items: ${itemsError.message}`);
      }
    }
  }

  const full = await fetchReceiptById(inserted.id);
  if (!full) throw new Error('Receipt saved, but failed to reload details.');
  return full;
}

export async function updateReceipt(params: {
  receiptId: string;
  draft: ReceiptDraft;
}): Promise<Receipt> {
  const supabase = requireSupabase();
  const { receiptId, draft } = params;
  const totalAmount = parseNumericInput(draft.total_amount);
  if (totalAmount === null || totalAmount < 0) {
    throw new Error('Invalid total amount.');
  }

  const { error: updateError } = await supabase
    .from('receipts')
    .update({
      category_id: draft.category_id,
      merchant_name: draft.merchant_name.trim(),
      receipt_number: draft.receipt_number.trim() || null,
      purchase_date: draft.purchase_date.trim(),
      currency: draft.currency,
      subtotal: parseNumericInput(draft.subtotal),
      tax: parseNumericInput(draft.tax),
      total_amount: totalAmount,
      notes: draft.notes.trim() || null,
    })
    .eq('id', receiptId);

  if (updateError) throw new Error(updateError.message);

  // Replace line items cleanly
  const { error: delError } = await supabase
    .from('receipt_items')
    .delete()
    .eq('receipt_id', receiptId);
  if (delError) throw new Error(delError.message);

  const itemRows = draft.items
    .filter((item) => item.name.trim().length > 0)
    .map((item, idx) => ({
      receipt_id: receiptId,
      name: item.name.trim(),
      quantity: item.quantity > 0 ? item.quantity : 1,
      unit_price: Math.max(0, Number(item.unit_price) || 0),
      total_price: Math.max(0, Number(item.total_price) || 0),
      sort_order: idx,
    }));

  if (itemRows.length > 0) {
    const { error: insError } = await supabase.from('receipt_items').insert(itemRows);
    if (insError) throw new Error(insError.message);
  }

  const full = await fetchReceiptById(receiptId);
  if (!full) throw new Error('Receipt updated, but failed to reload details.');
  return full;
}

export async function deleteReceipt(receipt: Pick<Receipt, 'id' | 'image_path'>): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('receipts').delete().eq('id', receipt.id);
  if (error) throw new Error(error.message);

  if (receipt.image_path) {
    // Best-effort storage cleanup; do not mask receipt deletion success
    await supabase.storage.from(RECEIPT_BUCKET).remove([receipt.image_path]).catch(() => {});
  }
}

async function readLocalUriAsBytes(localUri: string): Promise<ArrayBuffer | Uint8Array> {
  // 1. XMLHttpRequest handles Android file:// and content:// URIs reliably.
  // Check byteLength instead of `instanceof ArrayBuffer` (safe across Hermes realms).
  try {
    const buffer = await new Promise<ArrayBuffer | Uint8Array>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = () => {
        const resp = xhr.response as ArrayBuffer | Uint8Array | null;
        const okStatus = xhr.status === 200 || xhr.status === 0;
        if (okStatus && resp && typeof resp.byteLength === 'number' && resp.byteLength > 0) {
          resolve(resp);
        } else {
          reject(new Error(`Image read failed with status ${xhr.status}`));
        }
      };
      xhr.onerror = () => reject(new Error('Network/file error while reading receipt image.'));
      xhr.responseType = 'arraybuffer';
      xhr.open('GET', localUri, true);
      xhr.send(null);
    });
    if (buffer.byteLength > 0) return buffer;
  } catch {
    // Fallback to fetch below
  }

  // 2. fetch() fallback
  try {
    const response = await fetch(localUri);
    if (response.ok || response.status === 0) {
      const arrayBuffer = await response.arrayBuffer();
      if (arrayBuffer && arrayBuffer.byteLength > 0) {
        return arrayBuffer;
      }
    }
  } catch {
    // Fallback to ImageManipulator base64 below
  }

  // 3. Final Android-safe fallback via ImageManipulator base64 encoding
  try {
    const context = ImageManipulator.manipulate(localUri);
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      compress: 0.85,
      format: SaveFormat.JPEG,
      base64: true,
    });
    if (saved.base64) {
      const bytes = decodeBase64ToBytes(saved.base64);
      if (bytes.byteLength > 0) return bytes;
    }
  } catch {
    // Exhausted all readers
  }

  throw new Error('Could not read the selected receipt image. Please retake or pick it from your gallery again.');
}

export async function uploadReceiptImage(_userId: string, localUri: string): Promise<string> {
  const supabase = requireSupabase();
  const activeUserId = await requireAuthenticatedUserId(supabase);
  const fileBytes = await readLocalUriAsBytes(localUri);
  const extMatch = /\.([a-zA-Z0-9]+)(?:\?.*)?$/.exec(localUri);
  const rawExt = (extMatch?.[1] ?? 'jpg').toLowerCase();
  const ext = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'].includes(rawExt) ? rawExt : 'jpg';
  const contentType =
    ext === 'png'
      ? 'image/png'
      : ext === 'webp'
        ? 'image/webp'
        : ext === 'heic'
          ? 'image/heic'
          : ext === 'heif'
            ? 'image/heif'
            : 'image/jpeg';

  const filePath = `${activeUserId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from(RECEIPT_BUCKET).upload(filePath, fileBytes, {
    contentType,
    upsert: false,
  });

  if (error) throw new Error(`Image upload failed: ${error.message}`);
  return filePath;
}

export async function removeReceiptImage(imagePath: string): Promise<void> {
  const supabase = requireSupabase();
  await supabase.storage.from(RECEIPT_BUCKET).remove([imagePath]).catch(() => {});
}

export async function getReceiptSignedUrl(imagePath: string): Promise<string | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.storage
    .from(RECEIPT_BUCKET)
    .createSignedUrl(imagePath, 60 * 60);

  if (error) return null;
  return data?.signedUrl ?? null;
}
