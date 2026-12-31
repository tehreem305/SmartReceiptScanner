import { requireSupabase } from '@/lib/supabase';
import { CurrencyCode, Profile } from '@/types/receipt';

function formatAuthError(error: { message: string; code?: string; status?: number }): Error {
  const msg = error.message || 'Authentication failed.';
  const lower = msg.toLowerCase();
  if (
    error.code === 'over_email_send_rate_limit' ||
    error.status === 429 ||
    lower.includes('rate limit')
  ) {
    return new Error(
      'Too many verification emails were sent recently. Please wait a few minutes before requesting another email, or sign in if you already have an account.'
    );
  }
  if (lower.includes('email not confirmed')) {
    return new Error(
      'Your email is not confirmed yet. Please check your inbox (and spam folder) for the confirmation link before signing in.'
    );
  }
  return new Error(msg);
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw formatAuthError(error);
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
  if (error) throw formatAuthError(error);
  return data;
}

export async function signOutUser() {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw formatAuthError(error);
}

export async function sendPasswordReset(email: string) {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) throw formatAuthError(error);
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
