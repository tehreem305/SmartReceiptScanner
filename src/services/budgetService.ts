import { requireSupabase } from '@/lib/supabase';
import { Budget, CurrencyCode } from '@/types/receipt';

function normalizeBudget(row: any): Budget {
  return {
    id: row.id,
    user_id: row.user_id,
    category_id: row.category_id ?? null,
    category: row.categories ?? null,
    month: row.month,
    amount: Number(row.amount) || 0,
    currency: row.currency ?? 'PKR',
    alert_threshold_percent: Number(row.alert_threshold_percent) || 80,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function fetchBudgets(monthISO?: string): Promise<Budget[]> {
  const supabase = requireSupabase();
  let query = supabase
    .from('budgets')
    .select('*, categories (*)')
    .order('month', { ascending: false })
    .order('created_at', { ascending: true });

  if (monthISO) {
    query = query.eq('month', monthISO);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(normalizeBudget);
}

export async function saveBudget(params: {
  id?: string;
  userId: string;
  categoryId: string | null;
  month: string; // YYYY-MM-01
  amount: number;
  currency: CurrencyCode;
  alertThresholdPercent: number;
}): Promise<Budget> {
  const supabase = requireSupabase();

  if (params.id) {
    const { data, error } = await supabase
      .from('budgets')
      .update({
        category_id: params.categoryId,
        month: params.month,
        amount: params.amount,
        currency: params.currency,
        alert_threshold_percent: params.alertThresholdPercent,
      })
      .eq('id', params.id)
      .select('*, categories (*)')
      .single();

    if (error) throw new Error(error.message);
    return normalizeBudget(data);
  }

  const { data, error } = await supabase
    .from('budgets')
    .insert({
      user_id: params.userId,
      category_id: params.categoryId,
      month: params.month,
      amount: params.amount,
      currency: params.currency,
      alert_threshold_percent: params.alertThresholdPercent,
    })
    .select('*, categories (*)')
    .single();

  if (error) throw new Error(error.message);
  return normalizeBudget(data);
}

export async function deleteBudget(id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('budgets').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
