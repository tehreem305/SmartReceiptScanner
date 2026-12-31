import {
  AnalyticsSummary,
  BarDatum,
  Budget,
  BudgetProgress,
  Category,
  CategoryBreakdownItem,
  PeriodFilter,
  Receipt,
} from '@/types/receipt';

function parseISODateLocal(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function getStartOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function computeAnalytics(
  receipts: Receipt[],
  categories: Category[],
  period: PeriodFilter,
  now: Date = new Date()
): AnalyticsSummary {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const categoryMap = new Map<string, Category>(categories.map((c) => [c.id, c]));

  let periodStart: Date;
  let periodEnd: Date;
  let prevStart: Date;
  let prevEnd: Date;
  let daysInPeriod: number;

  if (period === 'Week') {
    periodStart = getStartOfWeek(today);
    periodEnd = new Date(periodStart);
    periodEnd.setDate(periodEnd.getDate() + 6);
    prevStart = new Date(periodStart);
    prevStart.setDate(prevStart.getDate() - 7);
    prevEnd = new Date(periodStart);
    prevEnd.setDate(prevEnd.getDate() - 1);
    daysInPeriod = 7;
  } else if (period === 'Month') {
    periodStart = new Date(today.getFullYear(), today.getMonth(), 1);
    periodEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    prevStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    prevEnd = new Date(today.getFullYear(), today.getMonth(), 0);
    daysInPeriod = Math.max(1, today.getDate());
  } else {
    periodStart = new Date(today.getFullYear(), 0, 1);
    periodEnd = new Date(today.getFullYear(), 11, 31);
    prevStart = new Date(today.getFullYear() - 1, 0, 1);
    prevEnd = new Date(today.getFullYear() - 1, 11, 31);
    const startOfYear = new Date(today.getFullYear(), 0, 1);
    daysInPeriod = Math.max(
      1,
      Math.floor((today.getTime() - startOfYear.getTime()) / 86_400_000) + 1
    );
  }

  const currentReceipts: Receipt[] = [];
  let previousPeriodTotal = 0;

  for (const r of receipts) {
    const dt = parseISODateLocal(r.purchase_date);
    if (!dt) continue;
    const amount = Number(r.total_amount) || 0;
    if (dt >= periodStart && dt <= periodEnd) {
      currentReceipts.push(r);
    } else if (dt >= prevStart && dt <= prevEnd) {
      previousPeriodTotal += amount;
    }
  }

  const total = currentReceipts.reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0);
  const changePercent =
    previousPeriodTotal > 0 ? ((total - previousPeriodTotal) / previousPeriodTotal) * 100 : null;
  const dailyAverage = total / Math.max(1, daysInPeriod);

  // Build chart buckets
  const bars: BarDatum[] = [];
  if (period === 'Week') {
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    for (let i = 0; i < 7; i++) {
      const target = new Date(periodStart);
      target.setDate(periodStart.getDate() + i);
      const dayReceipts = currentReceipts.filter((r) => {
        const dt = parseISODateLocal(r.purchase_date);
        return dt ? isSameDay(dt, target) : false;
      });
      bars.push({
        key: `d-${i}`,
        label: dayLabels[i],
        amount: dayReceipts.reduce((s, r) => s + (Number(r.total_amount) || 0), 0),
        count: dayReceipts.length,
      });
    }
  } else if (period === 'Month') {
    const totalDays = periodEnd.getDate();
    const ranges = [
      { key: 'w1', label: 'W1', start: 1, end: 7 },
      { key: 'w2', label: 'W2', start: 8, end: 14 },
      { key: 'w3', label: 'W3', start: 15, end: 21 },
      { key: 'w4', label: 'W4', start: 22, end: totalDays },
    ];
    for (const range of ranges) {
      const bucket = currentReceipts.filter((r) => {
        const dt = parseISODateLocal(r.purchase_date);
        if (!dt) return false;
        const d = dt.getDate();
        return d >= range.start && d <= range.end;
      });
      bars.push({
        key: range.key,
        label: range.label,
        amount: bucket.reduce((s, r) => s + (Number(r.total_amount) || 0), 0),
        count: bucket.length,
      });
    }
  } else {
    const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let m = 0; m < 12; m++) {
      const bucket = currentReceipts.filter((r) => {
        const dt = parseISODateLocal(r.purchase_date);
        return dt ? dt.getMonth() === m : false;
      });
      bars.push({
        key: `m-${m}`,
        label: monthLabels[m],
        amount: bucket.reduce((s, r) => s + (Number(r.total_amount) || 0), 0),
        count: bucket.length,
      });
    }
  }

  // Category breakdown
  const grouped = new Map<
    string,
    { categoryId: string | null; name: string; icon: string; color: string; amount: number; count: number }
  >();

  for (const r of currentReceipts) {
    const cat = (r.category_id && categoryMap.get(r.category_id)) || r.category || null;
    const key = cat?.id ?? '__uncategorized__';
    const existing = grouped.get(key) ?? {
      categoryId: cat?.id ?? null,
      name: cat?.name ?? 'Uncategorized',
      icon: cat?.icon ?? 'pricetag-outline',
      color: cat?.color ?? '#94A3B8',
      amount: 0,
      count: 0,
    };
    existing.amount += Number(r.total_amount) || 0;
    existing.count += 1;
    grouped.set(key, existing);
  }

  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(grouped.values())
    .sort((a, b) => b.amount - a.amount)
    .map((item) => ({
      ...item,
      percentage: total > 0 ? (item.amount / total) * 100 : 0,
    }));

  const highestCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;
  const highestReceipt =
    currentReceipts.length > 0
      ? currentReceipts.reduce((max, r) =>
          (Number(r.total_amount) || 0) > (Number(max.total_amount) || 0) ? r : max
        )
      : null;

  return {
    total,
    previousPeriodTotal,
    changePercent,
    dailyAverage,
    receiptCount: currentReceipts.length,
    bars,
    categoryBreakdown,
    highestCategory,
    highestReceipt,
  };
}

export function computeBudgetProgress(
  budgets: Budget[],
  receipts: Receipt[]
): BudgetProgress[] {
  return budgets.map((budget) => {
    const monthPrefix = budget.month.slice(0, 7); // YYYY-MM
    const spent = receipts
      .filter((r) => {
        if (!r.purchase_date.startsWith(monthPrefix)) return false;
        if (budget.category_id === null) return true;
        return r.category_id === budget.category_id;
      })
      .reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0);

    const limit = Number(budget.amount) || 0;
    const remaining = limit - spent;
    const percentUsed = limit > 0 ? (spent / limit) * 100 : 0;

    let status: BudgetProgress['status'] = 'healthy';
    if (percentUsed >= 100) status = 'exceeded';
    else if (percentUsed >= budget.alert_threshold_percent) status = 'warning';

    return {
      budget,
      spent,
      remaining,
      percentUsed,
      status,
    };
  });
}

export function getMonthSpendTotal(receipts: Receipt[], monthISO: string): number {
  const prefix = monthISO.slice(0, 7);
  return receipts
    .filter((r) => r.purchase_date.startsWith(prefix))
    .reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0);
}
