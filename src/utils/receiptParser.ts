import { CurrencyCode, OCRResult, ReceiptItem } from '@/types/receipt';

const MONTH_MAP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const NOISE_MERCHANT_PATTERN =
  /^(welcome|thank\s*you|thanks|tax\s*invoice|invoice|receipt|duplicate|copy|customer\s*copy|merchant\s*copy|cash\s*memo|sales\s*receipt|official\s*receipt|tel|phone|ph|fax|www\.|http|email|ntn|strn|gst|vat|date|time|cashier|server|table|bill|order|invoice\s*#?)/i;

const NON_ITEM_PATTERN =
  /\b(sub\s*-?\s*total|grand\s*total|net\s*total|total\s*due|total\s*payable|balance\s*due|amount\s*due|amount\s*paid|total\s*items|total\s*qty|items\s*count|total\s*tax|sales\s*tax|vat|gst|hst|pst|service\s*charge|discount|change|cash|tendered|card|visa|mastercard|debit|credit|rounding|loyalty|points|thank\s*you|receipt|invoice|tel|phone|cashier|server|table|date|time|ntn|strn|pos\s*fee|fbr)\b/i;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toValidISO(year: number, month: number, day: number): string | null {
  if (year < 100) year += year < 50 ? 2000 : 1900;
  if (year < 1995 || year > 2100) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) {
    return null;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function parseAmountToken(raw: string): number | null {
  let cleaned = raw
    .replace(/(?:Rs\.?|PKR|USD|EUR|GBP|AED|SAR|INR|CAD|CA\$|US\$|Dhs?\.?|SR|\$|€|£|₹)/gi, '')
    .replace(/[^\d.,-]/g, '')
    .replace(/^[.,]+|[.,]+$/g, '')
    .trim();
  if (!cleaned) return null;

  // Handle European format like 1.234,56
  if (/^\d{1,3}(\.\d{3})+,\d{2}$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d+,\d{2}$/.test(cleaned) && !cleaned.includes('.')) {
    cleaned = cleaned.replace(',', '.');
  } else {
    cleaned = cleaned.replace(/,/g, '');
  }

  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0 || num > 100_000_000) return null;
  return Number(num.toFixed(2));
}

function extractLastAmount(line: string): number | null {
  const matches = line.match(/(?:Rs\.?|PKR|USD|EUR|GBP|AED|SAR|INR|CAD|CA\$|\$|€|£|₹)?\s*(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})|\d+(?:[.,]\d{1,2})?)/gi);
  if (!matches || matches.length === 0) return null;
  const last = matches[matches.length - 1];
  return parseAmountToken(last);
}

export function detectCurrency(text: string): CurrencyCode | null {
  if (/\bPKR\b|\bRs\.?\s*\d/i.test(text) || /\bRupees?\b/i.test(text)) return 'PKR';
  if (/\bAED\b|\bDhs?\.?\b/i.test(text)) return 'AED';
  if (/\bSAR\b|\bSR\s*\d/i.test(text)) return 'SAR';
  if (/\bINR\b|₹/i.test(text)) return 'INR';
  if (/\bGBP\b|£/i.test(text)) return 'GBP';
  if (/\bEUR\b|€/i.test(text)) return 'EUR';
  if (/\bCAD\b|CA\$/i.test(text)) return 'CAD';
  if (/\bUSD\b|US\$|\$\s*\d/i.test(text)) return 'USD';
  return null;
}

export function extractMerchantName(lines: string[]): string | null {
  const candidates = lines.slice(0, 8);
  for (const rawLine of candidates) {
    const line = rawLine.trim().replace(/\s+/g, ' ');
    if (line.length < 2 || line.length > 60) continue;
    if (NOISE_MERCHANT_PATTERN.test(line)) continue;
    // Skip lines that are mostly numbers, symbols, dates, or phone numbers
    const letters = (line.match(/[A-Za-z]/g) ?? []).length;
    if (letters < 2) continue;
    if (/\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(line)) continue;
    if (/^\+?[\d\s\-()]{7,}$/.test(line)) continue;
    // Skip street address hints if another line is available
    if (/\b(street|st\.|road|rd\.|avenue|ave\.|block|sector|suite|floor|plaza)\b/i.test(line) && candidates.indexOf(rawLine) > 0) {
      continue;
    }
    return line;
  }
  return null;
}

export function extractPurchaseDate(text: string): string | null {
  // 1. YYYY-MM-DD or YYYY/MM/DD
  let m = /\b(20\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/.exec(text);
  if (m) {
    const iso = toValidISO(Number(m[1]), Number(m[2]), Number(m[3]));
    if (iso) return iso;
  }

  // 2. DD Mon YYYY (e.g. 04 Dec 2026)
  m = /\b(0?[1-9]|[12]\d|3[01])[\s\-/.,]+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/.,]+(\d{2,4})\b/i.exec(text);
  if (m) {
    const month = MONTH_MAP[m[2].toLowerCase()];
    const iso = month ? toValidISO(Number(m[3]), month, Number(m[1])) : null;
    if (iso) return iso;
  }

  // 3. Mon DD, YYYY (e.g. Dec 04, 2026)
  m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/.,]+(0?[1-9]|[12]\d|3[01])[\s\-/.,]+(\d{2,4})\b/i.exec(text);
  if (m) {
    const month = MONTH_MAP[m[1].toLowerCase()];
    const iso = month ? toValidISO(Number(m[3]), month, Number(m[2])) : null;
    if (iso) return iso;
  }

  // 4. DD/MM/YYYY or MM/DD/YYYY (prefer DD/MM if ambiguous unless second > 12)
  m = /\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|[12]\d|3[01])[-/.](\d{2,4})\b/.exec(text);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const y = Number(m[3]);
    const iso = b > 12 ? toValidISO(y, a, b) : toValidISO(y, b, a);
    if (iso) return iso;
  }

  return null;
}

export function extractReceiptNumber(text: string): string | null {
  const m =
    /\b(?:receipt|invoice|inv|bill|order|ref|txn|transaction|check|chk)\s*(?:no\.?|number|#|:|-)\s*([A-Z0-9][A-Z0-9\-/]{2,24})\b/i.exec(
      text
    );
  return m ? m[1].trim() : null;
}

export function extractAmounts(lines: string[]): {
  subtotal: number | null;
  tax: number | null;
  totalAmount: number | null;
} {
  let subtotal: number | null = null;
  let tax: number | null = null;
  let totalAmount: number | null = null;
  let totalScore = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const nextLine = lines[i + 1]?.trim() ?? '';

    const getAmountForLabel = (): number | null => {
      const sameLine = extractLastAmount(line);
      if (sameLine !== null) return sameLine;
      // Handle label on one line, amount on next line
      if (/^(?:Rs\.?|PKR|USD|EUR|GBP|AED|SAR|INR|CAD|\$|€|£|₹)?\s*\d[\d.,]*$/i.test(nextLine)) {
        return parseAmountToken(nextLine);
      }
      return null;
    };

    if (/\bsub\s*-?\s*total\b/i.test(line)) {
      const amt = getAmountForLabel();
      if (amt !== null) subtotal = amt;
      continue;
    }

    if (/\b(sales\s*tax|tax|gst|vat|hst|pst)\b/i.test(line) && !/tax\s*invoice|tax\s*id|tax\s*reg/i.test(line)) {
      // Avoid picking tax rate percentages like "GST 18%" without an amount
      const withoutPct = line.replace(/\d+(?:\.\d+)?\s*%/g, '');
      const amt = extractLastAmount(withoutPct);
      if (amt !== null) {
        tax = tax === null ? amt : Number((tax + amt).toFixed(2));
      }
      continue;
    }

    // Ignore misleading "total" lines
    if (/\b(total\s*items|total\s*qty|total\s*quantity|total\s*weight|total\s*discount|total\s*savings?)\b/i.test(line)) {
      continue;
    }

    let score = -1;
    if (/\b(grand\s*total|net\s*total|total\s*payable|amount\s*payable|amount\s*due|balance\s*due|total\s*amount)\b/i.test(line)) {
      score = 3;
    } else if (/^\s*total\b/i.test(line) || /\btotal\s*[:=]/i.test(line)) {
      score = 2;
    } else if (/\bamount\s*paid\b|\btotal\b/i.test(line)) {
      score = 1;
    }

    if (score >= 0) {
      const amt = getAmountForLabel();
      if (amt !== null && amt > 0 && score >= totalScore) {
        totalAmount = amt;
        totalScore = score;
      }
    }
  }

  return { subtotal, tax, totalAmount };
}

export function extractLineItems(lines: string[]): ReceiptItem[] {
  const items: ReceiptItem[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim().replace(/\s+/g, ' ');
    if (line.length < 4 || line.length > 80) continue;
    if (NON_ITEM_PATTERN.test(line)) continue;
    if (/\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(line)) continue;

    // Pattern A: "2 x Milk 1L 300.00" or "2x Coffee 650"
    let match = /^(\d+(?:\.\d+)?)\s*[xX*]\s+(.+?)\s+(?:Rs\.?|PKR|USD|\$|€|£)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|\d+(?:\.\d{1,2})?)$/.exec(line);
    if (match) {
      const qty = Number(match[1]) || 1;
      const name = match[2].trim();
      const total = parseAmountToken(match[3]);
      if (name.length >= 2 && /[A-Za-z]/.test(name) && total !== null && total > 0) {
        items.push({
          name,
          quantity: qty,
          unit_price: Number((total / qty).toFixed(2)),
          total_price: total,
        });
        continue;
      }
    }

    // Pattern B: "Milk 1L   2   150.00   300.00"
    match = /^(.+?)\s+(\d{1,3})\s+(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|\d+(?:\.\d{1,2})?)\s+(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|\d+(?:\.\d{1,2})?)$/.exec(line);
    if (match) {
      const name = match[1].trim();
      const qty = Number(match[2]) || 1;
      const unit = parseAmountToken(match[3]);
      const total = parseAmountToken(match[4]);
      if (name.length >= 2 && /[A-Za-z]/.test(name) && unit !== null && total !== null && total > 0) {
        items.push({
          name,
          quantity: qty,
          unit_price: unit,
          total_price: total,
        });
        continue;
      }
    }

    // Pattern C: "Whole Milk 1L       320.00"
    match = /^([A-Za-z][A-Za-z0-9\s\-&'/.()]{1,42}?)\s+(?:Rs\.?|PKR|USD|EUR|GBP|AED|SAR|\$|€|£)?\s*(\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})$/.exec(line);
    if (match) {
      const name = match[1].trim();
      const total = parseAmountToken(match[2]);
      if (
        name.length >= 2 &&
        total !== null &&
        total > 0 &&
        !/^(qty|price|amount|item|description|unit|rate|total)/i.test(name)
      ) {
        items.push({
          name,
          quantity: 1,
          unit_price: total,
          total_price: total,
        });
      }
    }
  }

  return items.slice(0, 50);
}

export function parseReceiptLines(
  rawLines: string[],
  engine: string,
  confidence: number | null = null
): OCRResult {
  const lines = rawLines
    .flatMap((chunk) => chunk.split(/\r?\n/))
    .map((l) => l.trim())
    .filter(Boolean);

  const rawText = lines.join('\n');
  const warnings: string[] = [];

  if (lines.length === 0) {
    warnings.push('No readable text detected. Try retaking with brighter lighting and sharper focus.');
  } else if (rawText.length < 20) {
    warnings.push('Very little text was detected. The image may be blurry, rotated, or cropped.');
  }

  const merchantName = extractMerchantName(lines);
  const purchaseDate = extractPurchaseDate(rawText);
  const receiptNumber = extractReceiptNumber(rawText);
  const currency = detectCurrency(rawText);
  const { subtotal, tax, totalAmount } = extractAmounts(lines);
  const items = extractLineItems(lines);

  if (totalAmount === null) {
    warnings.push('Could not reliably detect the total amount. Please enter or verify it manually.');
  }
  if (!merchantName) {
    warnings.push('Could not detect the merchant name. Please enter it manually.');
  }
  if (!purchaseDate) {
    warnings.push('Could not detect the receipt date. Verify the purchase date before saving.');
  }
  if (subtotal !== null && tax !== null && totalAmount !== null) {
    if (Math.abs(subtotal + tax - totalAmount) > 1.5) {
      warnings.push(
        `Extracted subtotal + tax (${(subtotal + tax).toFixed(2)}) differs from total (${totalAmount.toFixed(2)}).`
      );
    }
  }

  return {
    rawText,
    engine,
    confidence,
    merchantName,
    purchaseDate,
    receiptNumber,
    currency,
    subtotal,
    tax,
    totalAmount,
    items,
    warnings,
  };
}
