import { CurrencyCode, SUPPORTED_CURRENCIES } from '@/types/receipt';

const CURRENCY_MAP = new Map<CurrencyCode, string>(
  SUPPORTED_CURRENCIES.map((c) => [c.code, c.symbol])
);

export function getCurrencySymbol(currency: CurrencyCode = 'PKR'): string {
  return CURRENCY_MAP.get(currency) ?? currency;
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'PKR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const symbol = getCurrencySymbol(currency);
  const abs = Math.abs(safe);
  const formatted = abs.toLocaleString(currency === 'PKR' ? 'en-PK' : 'en-US', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${symbol} ${formatted}` : `${symbol} ${formatted}`;
}

export function formatCompactAmount(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (safe >= 1_000_000) return `${(safe / 1_000_000).toFixed(1)}M`;
  if (safe >= 1_000) return `${(safe / 1_000).toFixed(1)}k`;
  return safe.toFixed(0);
}

export function parseNumericInput(value: string): number | null {
  const cleaned = value.replace(/,/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function getTodayISODate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function formatMonthLabel(monthISO: string): string {
  const parts = monthISO.split('-').map(Number);
  if (parts.length < 2 || !parts[0] || !parts[1]) return monthISO;
  const date = new Date(parts[0], parts[1] - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return 'Unknown date';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return isoDate;

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dateStart = new Date(year, month, day);
  const diffDays = Math.round((todayStart.getTime() - dateStart.getTime()) / 86_400_000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function isValidISODate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function createClientRequestId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `req_${Date.now()}_${rand}`;
}

export function getInitials(nameOrEmail?: string | null): string {
  if (!nameOrEmail) return 'SR';
  const cleaned = nameOrEmail.trim();
  if (!cleaned) return 'SR';
  const base = cleaned.includes('@') ? cleaned.split('@')[0] : cleaned;
  const parts = base.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}
