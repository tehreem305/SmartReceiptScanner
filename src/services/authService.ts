import { requireSupabase } from '@/lib/supabase';
import { CurrencyCode, Profile } from '@/types/receipt';

export async function signInWithEmail(email: string, password: string) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signUpWithEmail(email: string, password: string, fullName: string) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
      },
    },
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signOutUser() {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function sendPasswordReset(email: string) {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) throw new Error(error.message);
}

export async function fetchUserProfile(userId: string): Promise<Profile | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Profile | null;
}

export async function updateUserProfile(
  userId: string,
  updates: {
    full_name?: string;
    default_currency?: CurrencyCode;
    monthly_budget_alert_percent?: number;
  }
): Promise<Profile> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...updates })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Profile;
}
