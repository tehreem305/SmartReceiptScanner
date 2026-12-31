import { ReceiptDraft } from '@/types/receipt';
import { isValidISODate, parseNumericInput } from './format';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  warnings: string[];
}

export function validateReceiptDraft(draft: ReceiptDraft): ValidationResult {
  const errors: Record<string, string> = {};
  const warnings: string[] = [];

  if (!draft.merchant_name.trim()) {
    errors.merchant_name = 'Merchant / store name is required.';
  } else if (draft.merchant_name.trim().length > 120) {
    errors.merchant_name = 'Merchant name must be 120 characters or fewer.';
  }

  if (!draft.purchase_date.trim()) {
    errors.purchase_date = 'Purchase date is required.';
  } else if (!isValidISODate(draft.purchase_date.trim())) {
    errors.purchase_date = 'Use YYYY-MM-DD format (e.g. 2026-12-04).';
  }

  const total = parseNumericInput(draft.total_amount);
  if (total === null) {
    errors.total_amount = 'Enter a valid total amount.';
  } else if (total < 0) {
    errors.total_amount = 'Total amount cannot be negative.';
  } else if (total === 0) {
    warnings.push('Total amount is 0. Confirm this is intentional.');
  } else if (total > 100_000_000) {
    errors.total_amount = 'Amount seems unusually high. Please double-check.';
  }

  const subtotal = parseNumericInput(draft.subtotal);
  if (draft.subtotal.trim() && (subtotal === null || subtotal < 0)) {
    errors.subtotal = 'Enter a valid non-negative subtotal.';
  }

  const tax = parseNumericInput(draft.tax);
  if (draft.tax.trim() && (tax === null || tax < 0)) {
    errors.tax = 'Enter a valid non-negative tax amount.';
  }

  // Cross-check subtotal + tax vs total
  if (total !== null && subtotal !== null && tax !== null) {
    const expected = subtotal + tax;
    if (Math.abs(expected - total) > 1) {
      warnings.push(
        `Subtotal + tax (${expected.toFixed(2)}) differs from total (${total.toFixed(2)}).`
      );
    }
  }

  // Cross-check line items sum vs subtotal/total
  if (draft.items.length > 0 && total !== null) {
    const itemsSum = draft.items.reduce((sum, item) => sum + (Number(item.total_price) || 0), 0);
    const compareTarget = subtotal !== null ? subtotal : total;
    if (itemsSum > 0 && Math.abs(itemsSum - compareTarget) > Math.max(2, compareTarget * 0.05)) {
      warnings.push(
        `Line items sum (${itemsSum.toFixed(2)}) differs from ${subtotal !== null ? 'subtotal' : 'total'} (${compareTarget.toFixed(2)}).`
      );
    }
  }

  for (let i = 0; i < draft.items.length; i++) {
    const item = draft.items[i];
    if (!item.name.trim()) {
      errors[`item_${i}`] = `Item #${i + 1} needs a name.`;
      break;
    }
    if (!Number.isFinite(item.total_price) || item.total_price < 0) {
      errors[`item_${i}`] = `Item #${i + 1} has an invalid price.`;
      break;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings,
  };
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePassword(password: string, isSignUp = false): string | null {
  if (!password) return 'Password is required.';
  if (isSignUp && password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  return null;
}

export function validateBudgetAmount(value: string): string | null {
  const num = parseNumericInput(value);
  if (num === null) return 'Enter a valid budget amount.';
  if (num <= 0) return 'Budget amount must be greater than zero.';
  if (num > 100_000_000) return 'Budget amount is too large.';
  return null;
}
