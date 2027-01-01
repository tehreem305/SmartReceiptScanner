export type CurrencyCode = 'PKR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SAR' | 'INR' | 'CAD';

export const SUPPORTED_CURRENCIES: { code: CurrencyCode; symbol: string; label: string }[] = [
  { code: 'PKR', symbol: 'Rs.', label: 'Pakistani Rupee (PKR)' },
  { code: 'USD', symbol: '$', label: 'US Dollar (USD)' },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP)' },
  { code: 'AED', symbol: 'AED', label: 'UAE Dirham (AED)' },
  { code: 'SAR', symbol: 'SAR', label: 'Saudi Riyal (SAR)' },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR)' },
  { code: 'CAD', symbol: 'CA$', label: 'Canadian Dollar (CAD)' },
];

export type PeriodFilter = 'Week' | 'Month' | 'Year';
export type SortOption = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc' | 'merchant_asc';

export interface Profile {
  id: string;
  full_name: string | null;
  default_currency: CurrencyCode;
  monthly_budget_alert_percent: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string | null;
  name: string;
  icon: string;
  color: string;
  is_default: boolean;
  created_at: string;
}

export interface ReceiptItem {
  id?: string;
  receipt_id?: string;
  name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  sort_order?: number;
}

export interface Receipt {
  id: string;
  user_id: string;
  category_id: string | null;
  category?: Category | null;
  merchant_name: string;
  receipt_number: string | null;
  purchase_date: string; // YYYY-MM-DD
  currency: CurrencyCode;
  subtotal: number | null;
  tax: number | null;
  total_amount: number;
  image_path: string | null;
  raw_ocr_text: string | null;
  ocr_confidence: number | null;
  ocr_engine: string | null;
  notes: string | null;
  client_request_id: string | null;
  created_at: string;
  updated_at: string;
  items?: ReceiptItem[];
}

export interface ReceiptDraft {
  merchant_name: string;
  receipt_number: string;
  purchase_date: string; // YYYY-MM-DD
  currency: CurrencyCode;
  category_id: string | null;
  subtotal: string;
  tax: string;
  total_amount: string;
  notes: string;
  items: ReceiptItem[];
  image_uri?: string | null;
  image_path?: string | null;
  raw_ocr_text?: string | null;
  ocr_confidence?: number | null;
  ocr_engine?: string | null;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string | null;
  category?: Category | null;
  month: string; // YYYY-MM-01
  amount: number;
  currency: CurrencyCode;
  alert_threshold_percent: number;
  created_at: string;
  updated_at: string;
}

export interface BudgetProgress {
  budget: Budget;
  spent: number;
  remaining: number;
  percentUsed: number;
  status: 'healthy' | 'warning' | 'exceeded';
  hasMixedCurrencies?: boolean;
}

export interface OCRResult {
  rawText: string;
  engine: string;
  confidence: number | null;
  merchantName: string | null;
  purchaseDate: string | null;
  receiptNumber: string | null;
  currency: CurrencyCode | null;
  subtotal: number | null;
  tax: number | null;
  discount?: number | null;
  totalAmount: number | null;
  items: ReceiptItem[];
  warnings: string[];
}

export interface BarDatum {
  key: string;
  label: string;
  amount: number;
  count: number;
}

export interface CategoryBreakdownItem {
  categoryId: string | null;
  name: string;
  icon: string;
  color: string;
  amount: number;
  count: number;
  percentage: number;
}

export interface AnalyticsSummary {
  total: number;
  previousPeriodTotal: number;
  changePercent: number | null;
  dailyAverage: number;
  receiptCount: number;
  bars: BarDatum[];
  categoryBreakdown: CategoryBreakdownItem[];
  highestCategory: CategoryBreakdownItem | null;
  highestReceipt: Receipt | null;
}
